#!/usr/bin/env python3
"""Run a reviewed release operation under the shared lock and hot-image guard."""
import argparse
import json
import pathlib
import subprocess

BASE = pathlib.Path('/home/ubuntu/wings-travel')

def validate(manifest, releases, image_reader, wip_release=None):
    if manifest.get('version') != 1 or manifest.get('transaction', {}).get('status') != 'completed':
        raise ValueError('Retention manifest missing, unsupported or incomplete; reconcile before activation')
    hot = {item['name']: item for item in manifest['hotReleases']}
    if len(hot) != 3:
        raise ValueError('Exactly three explicit retained release records required')
    if wip_release:
        wip = manifest.get('wipRelease')
        if not wip or wip.get('name') != wip_release or wip.get('status') != 'validated' or not wip.get('proofSha256') or not wip.get('owner'):
            raise ValueError('Explicit WIP lacks validated proof/owner')
        hot[wip_release] = wip
    checked = []
    for name in releases:
        if name not in hot or pathlib.PurePosixPath(name).name != name:
            raise ValueError('Release outside local rollback boundary: ' + name)
        item = hot[name]
        for field in ('appImageId', 'opsImageId'):
            identifier = item[field]
            actual = image_reader(identifier)
            if actual['id'] != identifier or actual['os'] != 'linux' or actual['architecture'] != 'arm64':
                raise ValueError('Retained image identity/platform mismatch: ' + identifier)
        checked.append(name)
    return checked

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
        for name in names:
            release = BASE / 'releases' / name
            if release.is_symlink() or release.resolve().parent != (BASE / 'releases').resolve():
                raise ValueError('Unsafe release path: ' + name)
            records = manifest['hotReleases'] + ([manifest['wipRelease']] if manifest.get('wipRelease') else [])
            item = next(item for item in records if item['name'] == name)
            for filename, field in [('APP_IMAGE_ID', 'appImageId'), ('OPS_IMAGE_ID', 'opsImageId')]:
                if (release / filename).read_text().strip() != item[field]:
                    raise ValueError('Retained release metadata changed: ' + name)
        print(json.dumps({'retainedReleaseGuard': 'passed', 'releases': checked}), flush=True)
        if command:
            # Only invoke reviewed commands whose complete rollback targets were declared.
            result = subprocess.run(command, pass_fds=(lock.fileno(),))
            raise SystemExit(result.returncode)

if __name__ == '__main__':
    main()
