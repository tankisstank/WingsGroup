#!/usr/bin/env python3
"""Run a reviewed release operation under the shared lock and hot-image guard."""
import argparse
import json
import pathlib
import re
import subprocess

BASE = pathlib.Path('/home/ubuntu/wings-travel')

def release_record(item):
    if (not isinstance(item, dict) or not isinstance(item.get('name'), str)
            or not re.fullmatch(r'release-[A-Za-z0-9-]+', item['name'])):
        raise ValueError('Invalid retained release record/name')
    for field in ('appImageId', 'opsImageId'):
        if not isinstance(item.get(field), str) or not re.fullmatch(r'sha256:[0-9a-f]{64}', item[field]):
            raise ValueError('Exact immutable image ID required: ' + field)
    if item['appImageId'] == item['opsImageId']:
        raise ValueError('Duplicate app/operations image roles')


def hot_records(manifest):
    if (not isinstance(manifest, dict) or type(manifest.get('version')) is not int
            or manifest['version'] != 1 or not isinstance(manifest.get('transaction'), dict)
            or manifest['transaction'].get('status') != 'completed'):
        raise ValueError('Retention manifest missing, unsupported or incomplete; reconcile before activation')
    # Missing count is the original v1 hot3 contract, never an implicit hot2 migration.
    count = manifest.get('hotReleaseCount', 3)
    records = manifest.get('hotReleases')
    if type(count) is not int or count not in (2, 3) or not isinstance(records, list) or len(records) != count:
        raise ValueError('Expected exactly two hot releases or legacy three records')
    for item in records:
        release_record(item)
    if len({item['name'] for item in records}) != count:
        raise ValueError('Duplicate retained release records')
    if len({(item['appImageId'], item['opsImageId']) for item in records}) != count:
        raise ValueError('Duplicate retained image pairs')
    if count == 2:
        for item, role in zip(records, ('current', 'previous')):
            if item.get('role') != role or not isinstance(item.get('source'), str) or not re.fullmatch(r'[0-9a-f]{40}', item['source']):
                raise ValueError('Hot2 requires ordered current/previous with full source SHA')
    return {item['name']: item for item in records}


def validate(manifest, releases, image_reader, wip_release=None):
    hot = hot_records(manifest)
    wip = manifest.get('wipRelease')
    if wip is not None and (not isinstance(wip, dict) or wip.get('name') in hot):
        raise ValueError('Invalid WIP or duplicate hot/WIP release')
    if wip_release:
        if (not wip or wip.get('name') != wip_release or wip.get('status') != 'validated'
                or not isinstance(wip.get('proofSha256'), str) or not re.fullmatch(r'[0-9a-f]{64}', wip['proofSha256'])
                or not isinstance(wip.get('owner'), str) or not wip['owner'].strip()):
            raise ValueError('Explicit WIP lacks validated proof/owner')
        release_record(wip)
        if manifest.get('hotReleaseCount') == 2 and (not isinstance(wip.get('source'), str)
                or not re.fullmatch(r'[0-9a-f]{40}', wip['source'])):
            raise ValueError('WIP requires full source SHA')
        hot[wip_release] = wip
    for name in releases:
        if name not in hot:
            raise ValueError('Release outside local rollback boundary: ' + name)
    # Under hot2, losing either pair must stop even a current-only operation.
    names = list(hot) if manifest.get('hotReleaseCount') == 2 else releases
    for name in names:
        item = hot[name]
        for field in ('appImageId', 'opsImageId'):
            identifier = item[field]
            actual = image_reader(identifier)
            if actual['id'] != identifier or actual['os'] != 'linux' or actual['architecture'] != 'arm64':
                raise ValueError('Retained image identity/platform mismatch: ' + identifier)
    return list(releases)

def image_reader(identifier):
    result = subprocess.run(['docker', 'image', 'inspect', '--format', '{{json .}}', identifier], capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise ValueError('Retained image unavailable: ' + identifier)
    image = json.loads(result.stdout)
    return {'id': image['Id'], 'os': image['Os'], 'architecture': image['Architecture']}

def main():
    import fcntl
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--release', required=True)
    parser.add_argument('--allow-validated-wip', action='store_true')
    parser.add_argument('--rollback-target', action='append', default=[])
    parser.add_argument('command', nargs=argparse.REMAINDER)
    arguments = parser.parse_args()
    command = arguments.command
    if command[:1] == ['--']:
        command = command[1:]
    with (BASE / 'shared/deploy.lock').open('r+') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        manifest = json.loads((BASE / 'shared/image-retention.json').read_text())
        if arguments.allow_validated_wip and arguments.release in arguments.rollback_target:
            raise ValueError('WIP cannot be declared as a rollback target')
        names = list(dict.fromkeys([arguments.release, *arguments.rollback_target]))
        checked = validate(manifest, names, image_reader, arguments.release if arguments.allow_validated_wip else None)
        metadata_names = list(hot_records(manifest)) if manifest.get('hotReleaseCount') == 2 else []
        for name in dict.fromkeys([*metadata_names, *names]):
            release = BASE / 'releases' / name
            if release.is_symlink() or release.resolve().parent != (BASE / 'releases').resolve():
                raise ValueError('Unsafe release path: ' + name)
            records = manifest['hotReleases'] + ([manifest['wipRelease']] if manifest.get('wipRelease') else [])
            item = next(item for item in records if item['name'] == name)
            fields = [('APP_IMAGE_ID', 'appImageId'), ('OPS_IMAGE_ID', 'opsImageId')]
            if manifest.get('hotReleaseCount') == 2:
                fields.append(('RELEASE_SHA', 'source'))
            for filename, field in fields:
                if (release / filename).read_text().strip() != item[field]:
                    raise ValueError('Retained release metadata changed: ' + name)
        if manifest.get('hotReleaseCount') == 2:
            for pointer, item in zip(('current', 'previous'), manifest['hotReleases']):
                link = BASE / pointer
                if not link.is_symlink() or link.resolve(strict=True) != BASE / 'releases' / item['name']:
                    raise ValueError('Retained release pointer changed: ' + pointer)
        print(json.dumps({'retainedReleaseGuard': 'passed', 'releases': checked}), flush=True)
        if command:
            # Only invoke reviewed commands whose complete rollback targets were declared.
            result = subprocess.run(command, pass_fds=(lock.fileno(),))
            raise SystemExit(result.returncode)

if __name__ == '__main__':
    main()
