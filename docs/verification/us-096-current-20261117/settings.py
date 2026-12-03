"""Frozen settings and shared observation helpers for this measurement only."""
import datetime
import json
from pathlib import Path
import subprocess
import time

ROOT = Path(__file__).resolve().parent
CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
CHROME_VERSION = '157.0.8103.79'
SESSION = 'us096-current-20261117'
ROUTES = [
    ('catalog', 'https://wingsgo.vn/'),
    ('group', 'https://wingsgroup.vn/'),
    ('tour', 'https://wingsgo.vn/tour/ha-noi-seoul-nami-everland-thu-vien-sach-hai-tao-7c'),
    ('departures', 'https://wingsgo.vn/lich-khoi-hanh'),
    ('campaign', 'https://wingsgo.vn/campaign/he-2026-han-quoc'),
    ('old-home', 'https://wingsgo.vn/ve-wingsgo'),
]
PROFILES = {
    'desktop': {'width': 1350, 'height': 900, 'deviceScaleFactor': 1,
                'mobile': False, 'cpuSlowdownMultiplier': 1, 'rttMs': 40, 'throughputKbps': 10240},
    'mobile': {'width': 390, 'height': 844, 'deviceScaleFactor': 1.75,
               'mobile': True, 'cpuSlowdownMultiplier': 4, 'rttMs': 150, 'throughputKbps': 1638.4},
}

def now():
    return datetime.datetime.now(datetime.timezone.utc).isoformat()

def save(name, value):
    with (ROOT / name).open('x', encoding='utf-8') as output:
        json.dump(value, output, ensure_ascii=False, indent=2)

def guard():
    lines = (ROOT / 'monitor-active.jsonl').read_text(encoding='utf-8').splitlines()
    sample = json.loads(lines[-1])
    age = (datetime.datetime.now(datetime.timezone.utc)
           - datetime.datetime.fromisoformat(sample['at'])).total_seconds()
    if not sample.get('safe') or sample.get('final') or age > 100:
        raise RuntimeError('Production monitor unsafe, ended or stale')
    return sample

def browser(*args):
    guard()
    result = subprocess.run(['agent-browser.cmd', '--session', SESSION, *args],
                            capture_output=True, text=True, encoding='utf-8', timeout=80)
    if result.returncode:
        raise RuntimeError(result.stderr + result.stdout)
    return result.stdout.strip()

if __name__ == '__main__':
    save('protocol.json', {'at': now(), 'routes': ROUTES, 'profiles': PROFILES,
        'lighthouse': '13.5.0', 'chrome': CHROME_VERSION, 'throttling': 'simulate',
        'ttfb': {'warmup': 2, 'samples': 20, 'intervalSeconds': 1, 'timeoutSeconds': 45,
                 'userAgent': 'WingsTravel-US096-current-measurement/1.0', 'http': '1.1'},
        'scope': 'Current public production only; no F0 gate, no INP field claim',
        'reuse': 'run-public-lighthouse.ps1 and run-public-ttfb.ps1 invocation/statistics patterns only; no old orchestration, policy or blocked URL patterns'})
