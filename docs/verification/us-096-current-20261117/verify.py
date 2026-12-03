"""Evidence completeness and fixed-condition checks, not a performance acceptance gate."""
import datetime
import json
from pathlib import Path
from settings import ROOT, ROUTES, PROFILES, CHROME_VERSION
from summarize import rows, summarize
from collect import extra_required

samples = rows('lighthouse-samples.jsonl')
requests = rows('ttfb-samples.jsonl')
monitor = rows('monitor-active.jsonl')
assert samples and requests and monitor
versions = json.loads((ROOT / 'versions.json').read_text(encoding='utf-8'))
assert versions['chrome'] == CHROME_VERSION and versions['lighthouse'] == '13.5.0'
identities = {(row['route'], row['profile'], row['sample']) for row in samples}
assert len(identities) == len(samples), 'Duplicate Lighthouse sample'
for name, url in ROUTES:
    for profile, expected in PROFILES.items():
        cohort = [row for row in samples if row['route'] == name and row['profile'] == profile]
        assert len(cohort) in (3, 5), f'Incomplete cohort {name}/{profile}'
        expected_count = 5 if extra_required(cohort[:3], profile) else 3
        assert len(cohort) == expected_count, f'Rerun rule mismatch {name}/{profile}'
        for row in cohort:
            assert row['url'] == url
            raw = json.loads((ROOT / row['raw']).read_text(encoding='utf-8'))
            assert (ROOT / row['html']).is_file()
            assert raw['lighthouseVersion'] == '13.5.0'
            assert 'HeadlessChrome/157.' in raw['environment']['hostUserAgent']
            assert raw['configSettings']['blockedUrlPatterns'] is None
            assert not raw['configSettings']['disableStorageReset']
            assert raw['configSettings']['throttlingMethod'] == 'simulate'
            for key in ['width', 'height', 'deviceScaleFactor', 'mobile']:
                assert raw['configSettings']['screenEmulation'][key] == expected[key]
            for key in ['rttMs', 'throughputKbps', 'cpuSlowdownMultiplier']:
                assert raw['configSettings']['throttling'][key] == expected[key]
            assert Path(row['command'][row['command'].index('--output=html') + 1].split('=', 1)[1]).is_absolute()
    cohort = [row for row in requests if row['route'] == name]
    assert sum(row['warmup'] for row in cohort) == 2
    assert sum(not row['warmup'] for row in cohort) == 20
    for row in cohort:
        assert '--http1.1' in row['command']
        assert row['command'][row['command'].index('--max-time') + 1] == '45'
        assert row['command'][row['command'].index('--user-agent') + 1] == 'WingsTravel-US096-current-measurement/1.0'
    for previous, current in zip(cohort, cohort[1:]):
        elapsed = (datetime.datetime.fromisoformat(current['at']) - datetime.datetime.fromisoformat(previous['at'])).total_seconds()
        assert elapsed - previous['metrics']['time_total'] >= .99, 'GET spacing violated'
for row in monitor:
    assert row.get('safe', row.get('final', False))
    assert row['readiness']['status'] == 'ready'
    assert row['current'] == monitor[0]['current']
    assert row['containers'] == monitor[0]['containers']
    assert not row['interference']
assert monitor[-1].get('final'), 'Final production snapshot missing'
summary = summarize()
print(json.dumps({'evidenceChecks': 'PASS', 'performanceGate': 'NOT_EVALUATED',
    'lighthouseReports': len(samples), 'ttfbSamples': summary['ttfbSamples'],
    'warmups': summary['warmups'], 'monitorSnapshots': len(monitor),
    'lighthouseErrors': sum(bool(row.get('error')) for row in samples),
    'ttfbErrors': sum(bool(row.get('error')) for row in requests),
    'rejectedChrome160Reports': len(list((ROOT / 'rejected-chrome160/lighthouse').glob('*.report.json')))}, indent=2))

