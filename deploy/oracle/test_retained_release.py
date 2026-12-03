"""Offline guard tests; Linux additionally proves the inherited flock with real children."""
import copy
import importlib.util
import io
import json
import os
import subprocess
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / 'artifacts/production-cleanup-20261201/policy-tests'
SPEC = importlib.util.spec_from_file_location('retained', Path(__file__).with_name('with-retained-release.py'))
guard = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(guard)


def record(number, role):
    return dict(name='release-fixture-' + str(number), role=role,
                source=format(number, '040x'), appImageId='sha256:' + format(number * 2, '064x'),
                opsImageId='sha256:' + format(number * 2 + 1, '064x'))


def manifest(count=2):
    records = [record(number, role) for number, role in enumerate(('current', 'previous', 'third'), 1)]
    return dict(version=1, hotReleaseCount=count, transaction={'status': 'completed'},
                hotReleases=records[:count], wipRelease=None)


def image(identifier):
    return dict(id=identifier, os='linux', architecture='arm64')


class ManifestTests(unittest.TestCase):
    def test_two_pairs_and_rollback(self):
        value = manifest()
        names = [item['name'] for item in value['hotReleases']]
        self.assertEqual(guard.validate(value, names, image), names)
        self.assertEqual(guard.validate(value, names[::-1], image), names[::-1])

    def test_legacy_three_is_explicit_compatibility(self):
        value = manifest(3)
        names = [item['name'] for item in value['hotReleases']]
        for explicit in (True, False):
            with self.subTest(explicit=explicit):
                if not explicit:
                    value.pop('hotReleaseCount')
                self.assertEqual(guard.validate(value, names, image), names)
        with self.assertRaises(ValueError):
            guard.validate(manifest(2) | {'hotReleaseCount': 3}, names[:2], image)

    def test_invalid_manifests_fail_before_image_inspection(self):
        cases = [None, [], {}, manifest() | {'version': True}, manifest() | {'version': 2},
                 manifest() | {'transaction': None}, manifest() | {'transaction': {'status': 'pending'}},
                 manifest() | {'hotReleases': {}}, manifest() | {'hotReleases': [None, None]}]
        for count in (None, True, 2.0, '2', 0, 1, 4):
            cases.append(manifest() | {'hotReleaseCount': count})
        value = manifest()
        value.pop('hotReleaseCount')
        cases.append(value)
        for field, replacement in [('name', '../escape'), ('name', None), ('appImageId', 'latest'),
                                   ('opsImageId', None), ('role', 'third'), ('source', 'short')]:
            value = manifest()
            value['hotReleases'][1][field] = replacement
            cases.append(value)
        cases.append(manifest() | {'hotReleases': [record(1, 'current'), record(1, 'previous')]})
        value = manifest()
        value['hotReleases'][1].update({key: value['hotReleases'][0][key] for key in ('appImageId', 'opsImageId')})
        cases.append(value)
        value = manifest(3)
        value['hotReleases'].append(copy.deepcopy(value['hotReleases'][0]))
        cases.append(value)
        value = manifest()
        value['hotReleases'].append(record(3, 'third'))
        cases.append(value)
        for value in cases:
            with self.subTest(value=value), patch.object(guard, 'image_reader') as reader:
                with self.assertRaises(ValueError):
                    guard.validate(value, ['release-fixture-1'], reader)
                reader.assert_not_called()

    def test_third_cold_unknown_and_missing_pair_block(self):
        for name in ('release-fixture-3', '../escape', 'release-unknown'):
            with self.subTest(name=name), self.assertRaisesRegex(ValueError, 'boundary'):
                guard.validate(manifest(), [name], image)
        for field in ('id', 'os', 'architecture'):
            def changed(identifier):
                result = image(identifier)
                if identifier == manifest()['hotReleases'][1]['opsImageId']:
                    result[field] = 'wrong'
                return result
            with self.subTest(field=field), self.assertRaisesRegex(ValueError, 'mismatch'):
                guard.validate(manifest(), ['release-fixture-1'], changed)
        with patch.object(guard.subprocess, 'run', return_value=subprocess.CompletedProcess([], 1)), \
                self.assertRaisesRegex(ValueError, 'unavailable'):
            guard.validate(manifest(), ['release-fixture-1'], guard.image_reader)

    def test_wip_requires_opt_in_and_valid_proof_and_owner(self):
        value = manifest()
        wip = record(4, 'wip') | dict(status='validated', owner='operator', proofSha256='a' * 64)
        value['wipRelease'] = wip
        with self.assertRaisesRegex(ValueError, 'boundary'):
            guard.validate(value, [wip['name']], image)
        self.assertEqual(guard.validate(value, [wip['name']], image, wip['name']), [wip['name']])
        for field, replacement in [('status', 'pending'), ('owner', ''), ('owner', '  '),
                                   ('proofSha256', 'not-a-proof'), ('appImageId', 'latest'),
                                   ('source', None), ('name', 'release-fixture-1')]:
            bad = copy.deepcopy(value)
            bad['wipRelease'][field] = replacement
            with self.subTest(field=field), self.assertRaises(ValueError):
                guard.validate(bad, [wip['name']], image, wip['name'])


@unittest.skipUnless(os.name == 'posix', 'Linux flock, descriptor and symlink checks')
class LockedTests(unittest.TestCase):
    def setUp(self):
        WORK.mkdir(parents=True, exist_ok=True)
        # WSL drvfs reports POSIX locks; use disposable Linux scratch for real FLOCK proof.
        self.temporary = tempfile.TemporaryDirectory(prefix='wingstravel-hot2-lock-')
        self.addCleanup(self.temporary.cleanup)
        self.base = Path(self.temporary.name)
        (self.base / 'shared').mkdir()
        (self.base / 'releases').mkdir()
        (self.base / 'shared/deploy.lock').touch()
        self.value = manifest()
        self.save()
        for item in self.value['hotReleases']:
            self.make_release(item)
            (self.base / item['role']).symlink_to(self.base / 'releases' / item['name'])

    def save(self):
        (self.base / 'shared/image-retention.json').write_text(json.dumps(self.value))

    def make_release(self, item):
        folder = self.base / 'releases' / item['name']
        folder.mkdir()
        for filename, field in [('APP_IMAGE_ID', 'appImageId'), ('OPS_IMAGE_ID', 'opsImageId'), ('RELEASE_SHA', 'source')]:
            (folder / filename).write_text(item[field])

    def invoke(self, *arguments):
        with patch.object(guard, 'BASE', self.base), patch.object(guard, 'image_reader', side_effect=image), \
                patch.object(sys, 'argv', ['guard', *arguments]), redirect_stdout(io.StringIO()):
            guard.main()

    def test_child_inherits_real_exclusive_lock_and_exit_status(self):
        child = r"""
import fcntl, os, re, sys
from pathlib import Path
lock = Path(sys.argv[1])
descriptors = []
for entry in Path('/proc/self/fd').iterdir():
    try:
        if os.path.samefile(entry, lock):
            descriptors.append(entry.name)
    except FileNotFoundError:
        pass
assert len(descriptors) == 1
info = Path('/proc/self/fdinfo/' + descriptors[0]).read_text()
assert re.search(r'lock:.*FLOCK\s+ADVISORY\s+WRITE', info)
with lock.open('r') as probe:
    try:
        fcntl.flock(probe, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        pass
    else:
        raise AssertionError('Inherited lock does not exclude another open')
raise SystemExit(7)
"""
        with self.assertRaises(SystemExit) as result:
            self.invoke('--release', 'release-fixture-1', '--rollback-target', 'release-fixture-2', '--',
                        sys.executable, '-B', '-c', child, str(self.base / 'shared/deploy.lock'))
        self.assertEqual(result.exception.code, 7)

    def test_busy_lock_prevents_command(self):
        import fcntl
        with (self.base / 'shared/deploy.lock').open('r+') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            with self.assertRaises(BlockingIOError):
                self.invoke('--release', 'release-fixture-1', '--', sys.executable, '-c', 'raise AssertionError()')

    def test_metadata_or_pointer_drift_prevents_command(self):
        previous = self.value['hotReleases'][1]
        folder = self.base / 'releases' / previous['name']
        for filename in ('APP_IMAGE_ID', 'OPS_IMAGE_ID', 'RELEASE_SHA'):
            path = folder / filename
            original = path.read_text()
            path.write_text('changed')
            with self.subTest(filename=filename), self.assertRaisesRegex(ValueError, 'metadata changed'):
                self.invoke('--release', 'release-fixture-1')
            path.write_text(original)
        (self.base / 'previous').unlink()
        (self.base / 'previous').symlink_to(self.base / 'releases' / 'release-fixture-1')
        with self.assertRaisesRegex(ValueError, 'pointer changed'):
            self.invoke('--release', 'release-fixture-1')

    def test_wip_cannot_be_rollback_and_does_not_replace_hot(self):
        wip = record(4, 'wip') | dict(status='validated', owner='operator', proofSha256='a' * 64)
        self.value['wipRelease'] = wip
        self.make_release(wip)
        self.save()
        self.invoke('--allow-validated-wip', '--release', wip['name'], '--rollback-target', 'release-fixture-1')
        with self.assertRaisesRegex(ValueError, 'WIP cannot'):
            self.invoke('--allow-validated-wip', '--release', wip['name'], '--rollback-target', wip['name'])
        with self.assertRaisesRegex(ValueError, 'boundary'):
            self.invoke('--release', 'release-fixture-1', '--rollback-target', wip['name'])

    def test_release_directory_symlink_is_still_rejected(self):
        folder = self.base / 'releases' / self.value['hotReleases'][1]['name']
        alternate = self.base / 'owned-alternate'
        folder.rename(alternate)
        folder.symlink_to(alternate)
        with self.assertRaisesRegex(ValueError, 'Unsafe release path'):
            self.invoke('--release', 'release-fixture-1')


if __name__ == '__main__':
    unittest.main(verbosity=2)
