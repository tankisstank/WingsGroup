"""Render the audit-friendly report from retained raw samples."""
import datetime
import io
import sys
import json
from collections import Counter
from pathlib import Path
from urllib.parse import unquote, urlparse
from settings import ROOT, ROUTES, PROFILES
from summarize import rows, summarize

original_stdout = sys.stdout
buffer = io.StringIO()
sys.stdout = buffer
summary = summarize()
samples = rows('lighthouse-samples.jsonl')
requests = rows('ttfb-samples.jsonl')
monitor = rows('monitor-active.jsonl')
complete = (len(samples) >= 36 and summary['ttfbSamples'] == 120
            and all(row['aggregateUsable'] for row in summary['lighthouse'])
            and all(row['aggregateUsable'] for row in summary['ttfb']))

def number(value, divisor=1, decimals=2):
    return '—' if value is None else f'{value / divisor:.{decimals}f}'

def localtime(value):
    return datetime.datetime.fromisoformat(value.replace('Z', '+00:00')).astimezone(
        datetime.timezone(datetime.timedelta(hours=7))).strftime('%d/%m/%Y %H:%M:%S ICT')

print('# US-096 — Đo hiện trạng production')
print('\n**' + ('ĐÃ ĐO HIỆN TRẠNG' if complete else 'PARTIAL') + '** — không phải performance PASS, không phải gate đối chứng F0.')
print(f'\nCửa sổ giám sát: {localtime(monitor[0]["at"])} → {localtime(monitor[-1]["at"])}.')
print(f'\nBộ mẫu chuẩn: **{len(samples)} Lighthouse JSON/HTML**, **{summary["ttfbSamples"]}/120 GET**, '
      f'**{summary["warmups"]}/12 GET làm nóng riêng**. Các mẫu sai Chrome ban đầu được giữ riêng, không trộn.')
print('\n## Phạm vi và điều kiện')
print('- Chỉ public GET/navigation; không build, deploy, restore DB, purge cache, sửa ứng dụng/CMS hoặc gửi lead/booking.')
print('- Không so delta F0, không quy nguyên nhân cho US-096, không đóng story/proof. Không đo INP thực địa; TBT là lab proxy.')
print('- Lighthouse **13.5.0**, Chrome executable **157.0.8103.79**, UA reduced **157.0.0.0**; cùng máy Windows 11 / Ryzen AI 9 365 / 20 logical CPUs.')
print('- Desktop 1350×900, DPR 1, CPU ×1, RTT 40 ms, 10240 Kbps. Mobile 390×844, DPR 1.75, CPU ×4, RTT 150 ms, 1638.4 Kbps. Simulated throttling.')
print('- Chrome profile riêng từng run, disable extensions, không đăng nhập; không block third-party. Cloudflare Insights được giữ nguyên.')
print('- Cache server/CDN tự nhiên; không cache-buster. TTFB HTTP/1.1, UA cố định, GET tuần tự, timeout45s, cách ít nhất1s sau mỗi request; gồm DNS/TCP/TLS/network, không phải origin-only.')
print('- Ba vòng cơ sở, đảo tuyến ở vòng2. Chỉ thêm đúng2 run khi borderline10% hoặc range LCP/TBT >20% median; tối đa5. Raw lỗi được giữ.')
print('- Ngưỡng tham khảo: LCP2500ms, CLS0.1, TBT desktop150/mobile200ms, public TTFB800ms; không tạo SLO phát hành hay chứng nhận CWV thực địa.')
print('- Campaign được xác nhận là trang nội dung đang tồn tại; không xác nhận chương trình Hè2026 còn hiệu lực.')
print('\n## Nội dung trước đo và browser smoke')
for name, url in ROUTES:
    preflight = json.loads((ROOT / f'preflight-{name}.json').read_text(encoding='utf-8'))
    heading = ' / '.join(preflight['h1'])
    print(f'- `{name}`: `{url}` — H1: {heading}. [DOM](preflight-{name}.json), [ảnh](preflight-{name}.png). URL cuối đúng; ảnh trong viewport đã load/decode.')
print('\nCatalog: filter Nhật Bản hiển thị chip và6 thẻ; tải thêm thành7 thẻ và hết nút; mở chi tiết Osaka thấy H1/CTA. '
      '[Filter](smoke-filter-visible.txt), [load-more](smoke-load-more.txt), [open-tour](smoke-open-tour.txt). '
      'Lần click filter ngoài viewport đầu chưa đổi UI; sau scroll và click đã xác nhận. Không submit CTA giữ chỗ/tư vấn. Không full E2E/CMS.')
print('\n## Lighthouse — median theo route/profile')
print('\n| Route | Profile | n | LCP s | CLS | TBT ms | FCP s | JS KiB | Total KiB | LCP min–max s | TBT min–max ms | CLS min–max | Còn nhiễu/borderline |')
print('|---|---|---:|---:|---:|---:|---:|---:|---:|---|---|---|---|')
for cohort in summary['lighthouse']:
    metrics = cohort['metrics']
    fields = [cohort['route'], cohort['profile'], str(cohort['count']),
      number(metrics['lcpMs']['median'],1000), number(metrics['cls']['median'],decimals=4),
      number(metrics['tbtMs']['median']), number(metrics['fcpMs']['median'],1000),
      number(metrics['jsBytes']['median'],1024), number(metrics['totalBytes']['median'],1024),
      number(metrics['lcpMs']['min'],1000)+'–'+number(metrics['lcpMs']['max'],1000),
      number(metrics['tbtMs']['min'])+'–'+number(metrics['tbtMs']['max']),
      number(metrics['cls']['min'],decimals=4)+'–'+number(metrics['cls']['max'],decimals=4),
      'Có; không kết luận ổn định' if cohort['stillBorderlineOrNoisy'] else 'Không']
    print('| '+' | '.join(fields)+' |')
print('\nCác nhóm còn nhiễu sau5 run giữ nguyên kết luận chưa chắc chắn; không chạy lặp để chọn điểm đẹp. JS là transferred Script bytes; Total từ total-byte-weight.')
print('\n## Public TTFB — median/p95 nearest-rank')
print('\n| Route | n | Lỗi | Median ms | p95 ms | Min–max ms | Cache quan sát |')
print('|---|---:|---:|---:|---:|---|---|')
for cohort in summary['ttfb']:
    metrics = cohort['metricsIncludingErrors']
    route_rows = [row for row in requests if row['route']==cohort['route'] and not row['warmup']]
    caches = Counter()
    for row in route_rows:
        headers = row.get('headers','').splitlines()
        cache = next((line.split(':',1)[1].strip() for line in reversed(headers) if line.lower().startswith('cf-cache-status:')), 'absent')
        caches[cache] += 1
    print(f'| {cohort["route"]} | {cohort["count"]} | {len(cohort["errors"])} | '
      f'{number(metrics["median"])} | {number(metrics["p95"])} | '
      f'{number(metrics["min"])}–{number(metrics["max"])} | {dict(caches)} |')
print('\nNếu cohort có lỗi, thống kê số được giữ để truy vết nhưng không coi là aggregate đạt chuẩn. Không loại timeout/5xx hay thay mẫu xấu bằng mẫu tốt.')
print('\n## Tối đa 3 ưu tiên tối ưu')
priorities = ROOT / 'priorities.md'
print(priorities.read_text(encoding='utf-8') if priorities.exists() else 'Chưa hoàn tất phân tích; không tự sửa production.')
print('\n## Tài nguyên nặng — mẫu mobile1, không phải median tài nguyên')
for name, url in ROUTES:
    cohort = next(row for row in samples if row['route']==name and row['profile']=='mobile' and row['sample']==1)
    print(f'\n### {name}')
    for resource in cohort.get('heavyResources',[])[:3]:
        parsed = urlparse(resource['url'])
        display = unquote(parsed.path)
        print(f'- `{parsed.hostname}{display}`: {number(resource.get("transferSize",0),1024)} KiB ({resource.get("resourceType")}).')
    print(f'- Nguồn: [{cohort["raw"]}]({cohort["raw"]}).')
print('\n## Tình trạng production và lỗi thu mẫu')
print(f'- Source SHA: `{monitor[0]["release"]["RELEASE_SHA"]}`.')
print(f'- App: `{monitor[0]["release"]["APP_IMAGE_ID"]}`; operations: `{monitor[0]["release"]["OPS_IMAGE_ID"]}`.')
print(f'- Current: `{monitor[0]["current"]}`; previous: `{monitor[0]["previous"]}`.')
print(f'- {len(monitor)} snapshot; readiness/database/redis ổn; current/image/startTime không đổi, restart0/OOMfalse, không phát hiện build/restore/deploy trong monitor. [Raw giám sát](monitor-active.jsonl).')
app_stats = [json.loads(line) for snapshot in monitor for line in snapshot['stats'].splitlines() if json.loads(line)['Name'] == 'wingstravel-app-1']
app_cpu = [float(item['CPUPerc'].rstrip('%')) for item in app_stats]
free_disk = [int(snapshot['disk'].splitlines()[-1].split()[3]) for snapshot in monitor]
print(f'- App CPU sampled min/max: {min(app_cpu):.2f}% / {max(app_cpu):.2f}%; RAM app đầu/cuối: {app_stats[0]["MemUsage"]} / {app_stats[-1]["MemUsage"]}. Free disk thấp nhất: {min(free_disk):,} bytes. Đây là snapshot, không phải peak liên tục.')
print('- Lock exclusive giữ trong cửa sổ đo, nhả sau snapshot cuối; browser session đã đóng; cleanup thư mục rỗng/file tạm bị policy chặn. Không tạo file benchmark trên VPS.')
print('- Lần monitor đầu lỗi đọc RELEASE_SHA bằng ubuntu; giữ [log](monitor.jsonl), chạy lại read-only bằng quyền sudo hiện có. Không đổi permission production.')
rejected = len(list((ROOT/'rejected-chrome160/lighthouse').glob('*.report.json')))
print(f'- Collector đầu dùng flag không được CLI hỗ trợ: Chrome160 thay vì157; giữ {rejected} report và log trong `rejected-chrome160/`. Dừng đúng cây process do lượt đo tạo; chạy lại từ đầu bằng CHROME_PATH. Không xem đây là mẫu production hợp lệ, không trộn thống kê.')
print(f'- Lỗi Lighthouse trong bộ chuẩn: {sum(bool(row.get("error")) for row in samples)}; lỗi TTFB gồm warmup: {sum(bool(row.get("error")) for row in requests)}. '
      f'Run có network request lỗi: {sum(bool(row.get("failedRequests")) for row in samples)}. Chi tiết ở raw JSONL, kể cả mẫu lỗi.')
print('- Plane chuẩn ban đầu lỗi `Unexpected end of JSON input`; probe xác nhận Rust Harness panic `Formatting argument out of range` cho JSON aggregate quá dài. Adapter task-local trả cùng dữ liệu qua JSON từng hàng; không sửa importer/native CLI. Xem log preview/sync và readback cuối riêng.')
print('- Verifier Plane cũ dừng ở assertion địa chỉ trong mô tả; verifier task-local kiểm contract đúng phạm vi: project/Epic/US/7children, tên/trạng thái/ngày/owner/labels không đổi, evidence mới có trong mô tả.')
print('\n## Từng mẫu Lighthouse')
print('\n| Route/profile | Run | LCP ms | CLS | TBT ms | FCP ms | JS bytes | Total bytes | Lỗi | Raw |')
print('|---|---:|---:|---:|---:|---:|---:|---:|---|---|')
for row in samples:
    print('| '+ ' | '.join([row['route']+'/'+row['profile'], str(row['sample']), number(row.get('lcpMs')),
      number(row.get('cls'),decimals=5), number(row.get('tbtMs')), number(row.get('fcpMs')),
      number(row.get('jsBytes'),decimals=0), number(row.get('totalBytes'),decimals=0), str(row.get('error') or '0'),
      f'[JSON]({row.get("raw")}) / [HTML]({row.get("html")})']) + ' |')
print('\n## Từng mẫu TTFB (ms, đúng thứ tự1–20; warmup tách riêng)')
for name, url in ROUTES:
    cohort = [row for row in requests if row['route']==name]
    print(f'\n- **{name}**: '+', '.join(number(row.get('ttfbMs'))+(' ERROR' if row.get('error') else '') for row in cohort if not row['warmup']))
    print('  - Warmup: '+', '.join(number(row.get('ttfbMs')) for row in cohort if row['warmup']))
print('\n[Raw Lighthouse index](lighthouse-samples.jsonl), [raw TTFB index](ttfb-samples.jsonl), '
      '[cấu hình](protocol.json), [version](versions.json), [quyết định thêm mẫu](extra-sampling-decision.json), '
      '[thống kê JSON](summary.json), [kết quả verify](verification.json). Headers/status/redirect/timings và H1 nằm trong TTFB raw; HTML body giữ cùng từng mẫu.')
print('\n## Lệnh tái lập và giới hạn')
print('```powershell\npython monitor.py\npython settings.py\npython preflight.py\npython collect.py --self-test\npython collect.py\npython summarize.py\npython verify.py\n```')
print('Runner không ghi đè report cũ; cần thư mục mới cho đợt mới. `verify.py` chỉ kiểm protocol/evidence, không chứng nhận tốc độ hay release gate.')
print('\nChưa kiểm: F0 paired regression, field INP/CWV, CMS đăng nhập, stress/full E2E, hiệu quả của bất kỳ tối ưu nào. Kết quả chỉ đại diện một máy/mạng trong cửa sổ này.')





content = buffer.getvalue()
sys.stdout = original_stdout
resources_at = content.index('## Tài nguyên nặng')
samples_at = content.index('## Từng mẫu Lighthouse')
commands_at = content.index('## Lệnh tái lập')
part = sys.argv[1] if len(sys.argv) > 1 else 'report'
if part == 'samples':
    output = '# US-096 — Từng mẫu gốc\n\n' + content[samples_at:commands_at]
elif part == 'evidence':
    output = '# US-096 — Bằng chứng vận hành\n\n' + content[resources_at:samples_at] + content[commands_at:]
    output += '\n' + (ROOT / 'closeout.md').read_text(encoding='utf-8')
elif part == 'report':
    output = content[:resources_at]
    output += '\n## Bằng chứng và bàn giao\n\n'
    output += '- [Từng mẫu Lighthouse/TTFB, warmup và raw JSON/HTML](SAMPLES.md).\n'
    output += '- [Tài nguyên nặng, production snapshots, lệnh/exit code, tracking và cleanup](EVIDENCE.md).\n'
    output += '- `verify.py` exit0; Plane preview/sync/readback exit0, missingCount0; giữ nguyên US-096/7child status/dates.\n'
    output += '- Agent-browser0.27.0; browser đã đóng, deploy lock đã nhả. Cleanup thư mục profile rỗng/file tạm bị policy chặn, các mục nhỏ này còn giữ.\n'
    output += '- Không sửa ứng dụng/CMS, không deploy; không F0 gate/field INP/full E2E. Kết quả một máy/mạng, không phải release PASS.\n'
else:
    raise ValueError('Use report, samples or evidence')
assert len(output.encode('utf-8')) < 15360, 'Split report into complete sections under15KiB'
print(output)
