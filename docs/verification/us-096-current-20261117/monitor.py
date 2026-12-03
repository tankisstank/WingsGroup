"""Task-owned SSH lock and read-only one-minute production observer."""
import base64
import datetime
import json
from pathlib import Path
import subprocess
import threading
import time

ROOT = Path(__file__).resolve().parent
SSH = ['ssh', '-i', 'C:/Users/VIETD/Downloads/ssh-key-2026-06-04.key',
       '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes',
       '-o', 'ConnectTimeout=15', '-o', 'ServerAliveInterval=15',
       '-o', 'ServerAliveCountMax=3', 'ubuntu@168.110.212.116']
REMOTE = r'''
import datetime, fcntl, json, os, select, subprocess, sys, time, urllib.request
from pathlib import Path
root = Path('/home/ubuntu/wings-travel')
lock = open(root / 'shared/deploy.lock', 'a')
def run(args):
    return subprocess.check_output(args, text=True, timeout=20).strip()
def snapshot():
    current = (root / 'current').resolve(strict=True)
    containers = json.loads(run(['docker', 'inspect', 'wingstravel-app-1',
                                 'wingstravel-postgres-1', 'wingstravel-redis-1']))
    readiness = None
    with urllib.request.urlopen('http://127.0.0.1:3000/api/health/ready', timeout=15) as response:
        readiness = json.load(response)
    image_id = next(item['Image'] for item in containers if item['Name'] == '/wingstravel-app-1')
    revision = run(['docker', 'image', 'inspect', '--format',
                    '{{index .Config.Labels "org.opencontainers.image.revision"}}', image_id])
    process_lines = run(['ps', '-eo', 'comm=,args=']).splitlines()
    interference = [line.split(None, 1)[0] for line in process_lines
                    if any(term in line for term in ['docker build', 'docker compose up',
                       'pg_restore', 'payload migrate', 'next build', 'buildctl build'])
                    and not line.lstrip().startswith(('python', 'sh ', 'bash ', 'sshd'))]
    return {
      'at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
      'current': str(current), 'previous': str((root / 'previous').resolve(strict=True)),
      'release': {field: (current / field).read_text().strip() if (current / field).is_file() else None
                  for field in ['RELEASE_SHA', 'APP_IMAGE_ID', 'OPS_IMAGE_ID']},
      'imageRevision': revision,
      'containers': [{'name': item['Name'], 'image': item['Image'],
         'startedAt': item['State']['StartedAt'], 'status': item['State']['Status'],
         'restarts': item['RestartCount'], 'oom': item['State']['OOMKilled']} for item in containers],
      'readiness': readiness,
      'stats': run(['docker', 'stats', '--no-stream', '--format', '{{json .}}',
                   'wingstravel-app-1', 'wingstravel-postgres-1', 'wingstravel-redis-1']),
      'memory': run(['free', '-b']), 'disk': run(['df', '-B1', '/']),
      'load': Path('/proc/loadavg').read_text().strip(),
      'interference': interference
    }
try:
    fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    baseline = None
    deadline = time.monotonic() + 7200
    while True:
        value = snapshot()
        signature = (value['current'], value['previous'], value['containers'])
        if baseline is None:
            baseline = signature
        unsafe = (signature != baseline or value['readiness'].get('status') != 'ready'
          or any(item['oom'] or item['status'] != 'running' for item in value['containers'])
          or bool(value['interference']))
        value['safe'] = not unsafe
        value['lockHeld'] = True
        print(json.dumps(value), flush=True)
        if unsafe or time.monotonic() >= deadline:
            break
        ready, _, _ = select.select([sys.stdin], [], [], 60)
        if ready:
            request = sys.stdin.readline()
            if not request or request.strip() == 'stop':
                value = snapshot()
                value.update(final=True, lockHeld=True)
                print(json.dumps(value), flush=True)
                break
except Exception as error:
    print(json.dumps({'at': datetime.datetime.now(datetime.timezone.utc).isoformat(),
                      'safe': False, 'error': str(error)}), flush=True)
    sys.exit(2)
finally:
    lock.close()
'''

def main():
    encoded = base64.b64encode(REMOTE.encode()).decode()
    command = 'sudo -n python3 -u -c "import base64;exec(base64.b64decode(\'' + encoded + '\'))"'
    process = subprocess.Popen(SSH + [command], stdin=subprocess.PIPE,
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    def stop_on_file():
        while process.poll() is None:
            if (ROOT / 'STOP-MONITOR').exists():
                process.stdin.write('stop\n')
                process.stdin.flush()
                return
            time.sleep(2)
    threading.Thread(target=stop_on_file, daemon=True).start()
    with (ROOT / 'monitor-active.jsonl').open('x', encoding='utf-8') as output:
        for line in process.stdout:
            output.write(line)
            output.flush()
            print(line.strip(), flush=True)
    error = process.stderr.read()
    if error:
        print(error, flush=True)
    code = process.wait()
    print(json.dumps({'monitorExit': code, 'at': datetime.datetime.now(datetime.timezone.utc).isoformat()}))
    return code

if __name__ == '__main__':
    raise SystemExit(main())

