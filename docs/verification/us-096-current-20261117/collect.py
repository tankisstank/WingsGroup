"""Sequential current-production sampler, deliberately independent of F0 orchestration."""
import datetime
import html
import json
import math
import os
from pathlib import Path
import re
import statistics
import subprocess
import sys
import time
from settings import ROOT, ROUTES, PROFILES, CHROME, CHROME_VERSION, guard, now, save

AUDITS = {'lcpMs': 'largest-contentful-paint', 'cls': 'cumulative-layout-shift',
          'tbtMs': 'total-blocking-time', 'fcpMs': 'first-contentful-paint',
          'totalBytes': 'total-byte-weight'}
ROWS = []
CONSECUTIVE_5XX = 0

def median(values):
    return statistics.median(values) if values and all(value is not None for value in values) else None

def p95(values):
    return sorted(values)[math.ceil(len(values) * .95) - 1] if values and all(value is not None for value in values) else None

def extra_required(rows, profile):
    if any(row.get('error') for row in rows):
        return False
    for metric, threshold in [('lcpMs', 2500), ('cls', .1),
                               ('tbtMs', 150 if profile == 'desktop' else 200)]:
        values = [row.get(metric) for row in rows]
        middle = median(values)
        if middle is None:
            continue
        if abs(middle - threshold) <= .1 * threshold:
            return True
        if metric != 'cls' and max(values) - min(values) > .2 * middle:
            return True
    return False

def append(name, row):
    with (ROOT / name).open('a', encoding='utf-8') as output:
        output.write(json.dumps(row, ensure_ascii=False) + '\n')

def execute(command, logfile, timeout=240):
    guard()
    started = time.monotonic()
    with logfile.open('x', encoding='utf-8') as output:
        process = subprocess.Popen(command, stdout=output, stderr=subprocess.STDOUT,
                                   cwd=ROOT, text=True, env=dict(os.environ, CHROME_PATH=CHROME))
        try:
            while process.poll() is None:
                guard()
                if time.monotonic() - started > timeout:
                    raise TimeoutError('Owned sample exceeded timeout')
                time.sleep(2)
        except Exception:
            subprocess.run(['taskkill', '/PID', str(process.pid), '/T', '/F'],
                           capture_output=True, timeout=20)
            process.wait(timeout=20)
            raise
    return process.returncode

def lighthouse(name, url, profile, number):
    dimensions = PROFILES[profile]
    label = f'{name}-{profile}-{number}'
    prefix = ROOT / 'lighthouse' / label
    profile_path = ROOT / 'profiles' / label
    profile_path.mkdir(parents=True, exist_ok=False)
    flags = (f'--headless=new --disable-extensions --no-first-run --no-default-browser-check '
             f'--user-data-dir={profile_path.as_posix()} '
             f'--window-size={dimensions["width"]},{dimensions["height"]}')
    command = ['npx.cmd', '--offline', 'lighthouse@13.5.0', url,
               '--only-categories=performance', '--preset=' + ('desktop' if profile == 'desktop' else 'perf'),
               '--throttling-method=simulate', '--output=json', '--output=html',
               '--output-path=' + str(prefix),
               '--chrome-flags=' + flags, '--quiet']
    for key in ['width', 'height', 'deviceScaleFactor', 'mobile']:
        value = str(dimensions[key]).lower()
        command.append('--screenEmulation.' + key + '=' + value)
    for key in ['cpuSlowdownMultiplier', 'rttMs', 'throughputKbps']:
        command.append('--throttling.' + key + '=' + str(dimensions[key]))
    row = {'route': name, 'url': url, 'profile': profile, 'sample': number,
           'at': now(), 'command': command, 'error': None}
    try:
        row['exit'] = execute(command, prefix.with_suffix('.log'))
        report_path = Path(str(prefix) + '.report.json')
        row['raw'] = str(report_path.relative_to(ROOT))
        raw = json.loads(report_path.read_text(encoding='utf-8'))
        row['html'] = str(Path(str(prefix) + '.report.html').relative_to(ROOT))
        row['finalUrl'] = raw.get('finalDisplayedUrl', raw.get('finalUrl'))
        row['lighthouseVersion'] = raw['lighthouseVersion']
        row['hostUserAgent'] = raw['environment']['hostUserAgent']
        row['configSettings'] = raw['configSettings']
        row['warnings'] = raw.get('runWarnings', [])
        for metric, audit in AUDITS.items():
            row[metric] = raw['audits'].get(audit, {}).get('numericValue')
        requests = raw['audits']['network-requests']['details']['items']
        row['jsBytes'] = sum(item.get('transferSize', 0) for item in requests if item.get('resourceType') == 'Script')
        row['failedRequests'] = [item for item in requests if item.get('failed') or item.get('statusCode', 200) >= 400]
        row['heavyResources'] = sorted(requests, key=lambda item: item.get('transferSize', 0), reverse=True)[:10]
        row['opportunities'] = [{'id': key, 'title': audit.get('title'), 'displayValue': audit.get('displayValue'),
             'details': audit.get('details')} for key, audit in raw['audits'].items()
             if audit.get('score') is not None and audit.get('score') < .9
             and ('insight' in key or key in ['unused-javascript', 'unused-css-rules', 'mainthread-work-breakdown', 'bootup-time'])]
        if (row['exit'] or raw.get('runtimeError') or row['finalUrl'] != url
            or raw['lighthouseVersion'] != '13.5.0' or ('HeadlessChrome/' + CHROME_VERSION.split('.')[0] + '.') not in row['hostUserAgent']
            or any(row.get(metric) is None for metric in AUDITS)):
            row['error'] = raw.get('runtimeError') or 'Exit, URL, version or metric validation failed'
    except Exception as error:
        row['error'] = str(error)
    finally:
        row['finishedAt'] = now()
        append('lighthouse-samples.jsonl', row)
        ROWS.append(row)
        print(json.dumps({key: row.get(key) for key in ['route', 'profile', 'sample', 'lcpMs', 'tbtMs', 'cls', 'error']}), flush=True)
    guard()
    return row

def ttfb(name, url, number, warmup):
    global CONSECUTIVE_5XX
    guard()
    prefix = ROOT / 'ttfb' / f'{name}-{"warm" if warmup else "sample"}-{number}'
    command = ['curl.exe', '--http1.1', '--silent', '--show-error', '--location',
        '--max-redirs', '5', '--proto-redir', '=https', '--max-time', '45',
        '--connect-timeout', '15', '--compressed', '--user-agent',
        'WingsTravel-US096-current-measurement/1.0', '--dump-header', str(prefix.with_suffix('.headers')),
        '--output', str(prefix.with_suffix('.body')), '--write-out', '%{json}', url]
    started = now()
    result = subprocess.run(command, capture_output=True, text=True, encoding='utf-8', timeout=55)
    row = {'route': name, 'url': url, 'sample': number, 'warmup': warmup, 'at': started,
           'exit': result.returncode, 'stderr': result.stderr, 'command': command}
    try:
        metrics = json.loads(result.stdout)
        row['metrics'] = metrics
        row['ttfbMs'] = metrics['time_starttransfer'] * 1000
        row['status'] = metrics['http_code']
        body = prefix.with_suffix('.body').read_text(encoding='utf-8', errors='replace')
        row['h1'] = [html.unescape(re.sub('<[^>]+>', '', match)).strip()
                      for match in re.findall(r'<h1\b[^>]*>(.*?)</h1>', body, re.I | re.S)]
        expected = json.loads((ROOT / f'preflight-{name}.json').read_text(encoding='utf-8'))
        row['error'] = None if (not result.returncode and metrics['http_code'] == 200
            and metrics['url_effective'] == url and row['h1'] == expected['h1']) else 'HTTP/URL/H1/curl mismatch'
        row['headers'] = prefix.with_suffix('.headers').read_text(encoding='utf-8', errors='replace')
        CONSECUTIVE_5XX = CONSECUTIVE_5XX + 1 if metrics['http_code'] >= 500 else 0
    except Exception as error:
        row['error'] = str(error)
    append('ttfb-samples.jsonl', row)
    if CONSECUTIVE_5XX >= 2:
        raise RuntimeError('Consecutive 5xx; sampling stopped')
    guard()
    time.sleep(1)
    return row

def self_test():
    assert median([3, 1, 2]) == 2
    assert median([4, 1, 3, 2]) == 2.5
    assert p95(list(range(1, 21))) == 19
    assert median([1, None, 3]) is None
    stable = [{'lcpMs': 1500, 'tbtMs': 20, 'cls': 0, 'error': None}] * 3
    assert not extra_required(stable, 'desktop')
    assert extra_required([dict(row, lcpMs=2400) for row in stable], 'desktop')
    assert extra_required([stable[0], stable[1], dict(stable[2], tbtMs=100)], 'desktop')
    assert not extra_required([dict(stable[0], error='timeout')], 'desktop')
    print('SELF_TEST_OK: median, nearest-rank p95, missing values, bounded rerun rules')

def main():
    self_test()
    for directory in ['lighthouse', 'profiles', 'ttfb']:
        (ROOT / directory).mkdir(exist_ok=False)
    version = subprocess.check_output(['npx.cmd', '--offline', 'lighthouse@13.5.0', '--version'], text=True).strip()
    chrome_version = subprocess.check_output(['powershell', '-NoProfile', '-Command',
        "(Get-Item -LiteralPath '" + CHROME + "').VersionInfo.ProductVersion"], text=True).strip()
    save('versions.json', {'at': now(), 'lighthouse': version, 'chrome': chrome_version,
         'curl': subprocess.check_output(['curl.exe', '--version'], text=True),
         'node': subprocess.check_output(['node', '--version'], text=True),
         'platform': sys.platform})
    assert version == '13.5.0' and chrome_version == CHROME_VERSION
    try:
        for number in range(1, 4):
            routes = ROUTES if number % 2 else list(reversed(ROUTES))
            for name, url in routes:
                for profile in PROFILES:
                    lighthouse(name, url, profile, number)
        extras = [(name, url, profile) for name, url in ROUTES for profile in PROFILES
            if extra_required([row for row in ROWS if row['route'] == name and row['profile'] == profile], profile)]
        save('extra-sampling-decision.json', {'at': now(), 'configurations': extras})
        for number in [4, 5]:
            for name, url, profile in (extras if number == 4 else list(reversed(extras))):
                lighthouse(name, url, profile, number)
        for name, url in ROUTES:
            for number in [1, 2]:
                ttfb(name, url, number, True)
            for number in range(1, 21):
                ttfb(name, url, number, False)
            print('TTFB completed ' + name, flush=True)
        save('collection-result.json', {'status': 'COLLECTED', 'at': now(), 'reports': len(ROWS),
                                       'note': 'Not a performance PASS or F0 gate'})
    except Exception as error:
        save('collection-result.json', {'status': 'PARTIAL', 'at': now(), 'reports': len(ROWS), 'reason': str(error)})
        raise

if __name__ == '__main__':
    if '--self-test' in sys.argv:
        self_test()
    else:
        main()


