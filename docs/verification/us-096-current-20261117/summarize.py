"""Reproducible statistics; never silently drop failures from a cohort."""
import json
import statistics
from pathlib import Path
from collect import median, p95, extra_required
from settings import ROOT, ROUTES, PROFILES


def rows(name):
    target = ROOT / name
    return [json.loads(line) for line in target.read_text(encoding='utf-8').splitlines()] if target.exists() else []


def describe(values):
    complete = bool(values) and all(isinstance(value, (int, float)) for value in values)
    return {'samples': values, 'median': median(values),
            'min': min(values) if complete else None,
            'max': max(values) if complete else None,
            'range': max(values) - min(values) if complete else None,
            'p95': p95(values)}


def summarize():
    samples = rows('lighthouse-samples.jsonl')
    requests = rows('ttfb-samples.jsonl')
    result = {'scope': 'Current production only. No paired F0 gate; no performance PASS.',
              'lighthouseReports': len(samples), 'ttfbSamples': sum(not row['warmup'] for row in requests),
              'warmups': sum(row['warmup'] for row in requests), 'lighthouse': [], 'ttfb': []}
    for name, url in ROUTES:
        for profile in PROFILES:
            cohort = [row for row in samples if row['route'] == name and row['profile'] == profile]
            failed = [row for row in cohort if row.get('error')]
            result['lighthouse'].append({'route': name, 'url': url, 'profile': profile,
                'count': len(cohort), 'errors': [{'sample': row['sample'], 'error': row['error']} for row in failed],
                'metrics': {metric: describe([row.get(metric) for row in cohort])
                            for metric in ['lcpMs', 'cls', 'tbtMs', 'fcpMs', 'jsBytes', 'totalBytes']},
                'aggregateUsable': len(cohort) >= 3 and not failed,
                'stillBorderlineOrNoisy': len(cohort) >= 5 and extra_required(cohort, profile),
                'failedRequests': [{'sample': row['sample'], 'requests': row['failedRequests']}
                                   for row in cohort if row.get('failedRequests')],
                'raw': [row.get('raw') for row in cohort]})
        cohort = [row for row in requests if row['route'] == name and not row['warmup']]
        failures = [row for row in cohort if row.get('error')]
        numeric = describe([row.get('ttfbMs') for row in cohort])
        result['ttfb'].append({'route': name, 'count': len(cohort),
            'errors': [{'sample': row['sample'], 'error': row['error']} for row in failures],
            'aggregateUsable': len(cohort) == 20 and not failures,
            'metricsIncludingErrors': numeric,
            'statuses': [row.get('status') for row in cohort],
            'redirects': [row.get('metrics', {}).get('num_redirects') for row in cohort]})
    return result


if __name__ == '__main__':
    print(json.dumps(summarize(), ensure_ascii=False, indent=2))
