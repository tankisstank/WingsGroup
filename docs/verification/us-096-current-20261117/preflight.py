"""Read public DOM/media and save screenshots without submitting any forms."""
import base64
import json
from settings import ROOT, ROUTES, browser, now, save

EXPRESSION = r'''JSON.stringify({
  url: location.href,
  title: document.title,
  h1: [...document.querySelectorAll('h1')].map(element => element.innerText),
  text: document.body.innerText.slice(0, 3500),
  images: [...document.images].map(element => ({
    src: element.currentSrc || element.src,
    alt: element.alt,
    complete: element.complete,
    naturalWidth: element.naturalWidth,
    loading: element.loading,
    visible: element.getBoundingClientRect().top < innerHeight && element.getBoundingClientRect().bottom > 0
  })),
  links: [...document.querySelectorAll('main a[href]')].slice(0, 15).map(element => ({
    text: element.innerText.slice(0, 120), href: element.href
  })),
  userAgent: navigator.userAgent,
  viewport: [innerWidth, innerHeight, devicePixelRatio]
})'''

for name, url in ROUTES:
    started = now()
    navigation = browser('open', url)
    browser('wait', '--load', 'networkidle')
    raw = browser('eval', '-b', base64.b64encode(EXPRESSION.encode()).decode())
    data = json.loads(raw)
    if isinstance(data, str):
        data = json.loads(data)
    data.update(at=started, navigation=navigation)
    save('preflight-' + name + '.json', data)
    browser('screenshot', str(ROOT / ('preflight-' + name + '.png')))
    print(json.dumps({'route': name, 'url': data['url'], 'h1': data['h1'],
        'title': data['title'], 'visibleBroken': [image for image in data['images']
           if image['visible'] and (not image['complete'] or not image['naturalWidth'])]}, ensure_ascii=False), flush=True)
