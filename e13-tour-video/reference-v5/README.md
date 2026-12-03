# WingsGo Japan MP4 demo

- Output: wingsgo-japan-demo.mp4, 1280×720, 30fps, 72 seconds, H.264, silent.
- Source composition: entry.tsx. Isolated dependencies pinned in package.json/bun.lock.
- Render: `bunx remotion render entry.tsx WingsGoJapan wingsgo-japan-demo.mp4 --codec=h264 --crf=20 --concurrency=2`
- Source tour: https://wingsgo.vn/tour/tour-6n5d-osaka-kobe-kyoto-nui-phu-si-tokyo-kix-nrt
- Tour HTML snapshot retrieved 2026-11-05. Images downloaded from that page's WingsGo media URLs; image-sources.json records original URLs. Local files: fuji.jpg, kobe.jpg, osaka.webp, kyoto.webp, train.jpg, tokyo.jpg.
- Basemap: Natural Earth 1:50m country polygons, Japan only, public domain; downloaded from nvkelso/natural-earth-vector. countries-50m.json is the source, geography.json the selected feature.
- Regional projection scales longitude by cos(35°); marker coordinates are approximate city/area centers for demonstration, not verified attraction coordinates or actual road/rail geometries.
- Main map is a Japan route overview; international flight legs are described in titles, not drawn to scale.
- Day 2 reflects Kobe then return Osaka; day 4 includes conditional Fuji station 5; day 5 Akihabara remains conditional. No price or departure date is embedded.
- This is a local concept demo, not a published advertisement. Reuse of tour images in external distribution needs owner confirmation of rights. No CMS, production site, existing framework source, or database changed.
- Scope deliberately omits voice, music, geocoding service, MapLibre, CMS integration and background-job infrastructure.

## Revision 2 — transport and camera
- Output: wingsgo-japan-demo-v2.mp4 (72 seconds, 1280×720, 30fps).
- Map enlarged to 760×470; photo moved to side panel.
- Day 1 and day 6: airplane moving along the international segment. Days 2/3/5 and Fuji local tour: coach. Day 4 transfer: train icon labeled as an illustrative Shinkansen experience; actual boarding/alighting stations are not specified in the source.
- Camera bounds derive from each route's projected endpoints, with reserved label margins. Camera center and logarithmic scale ease between the previous and current route. Vehicle position follows cumulative segment distance; airplane heading follows the projected tangent.
- Geography expanded from the same Natural Earth 50m dataset to nine regional countries for the Hanoi/Japan views. High zoom remains a schematic country outline, not street-level cartography.
- Day 3 Osaka departure is illustrative because the source permits overnight Kyoto or Osaka; internal Fuji order is also illustrative. These qualifications appear on screen.
- Verify: `bun verify.ts`; render: `bunx remotion render entry.tsx WingsGoJapan wingsgo-japan-demo-v2.mp4 --codec=h264 --crf=20 --concurrency=2`.

## Revision 3 — complete tour context and Flaticon assets
- Output: wingsgo-japan-demo-v3.mp4. Asset source/author links: FLATICON-CREDITS.md. Attribution is present in every frame.
- TourMap.tsx renders the full chronological domestic route on both the focus map and the persistent Japan overview. Completed scene legs remain solid mint; future legs remain dashed, including the next city after the current transfer. Current progress fills solid behind the moving vehicle.
- International segments are shown on the focus map during flight scenes; omitted from the domestic inset to avoid lines crossing Japan out of context. The heading and next-day text preserve flight context.
- A separate local-visit schematic shows attractions within the day, with completed and upcoming nodes/links. This is a narrative sequence, not verified roads or literal GPS tracking. Conditional Fuji station 5 and Akihabara remain marked with an asterisk and conditional notes.
- Camera includes the next available domestic stop. The inset stays at tour scale while the main map changes scale. Detailed POIs without approved coordinates are represented as a schematic rather than invented geographic positions.
- Core data and chronology are separated into routes.ts and itinerary.ts. No new dependencies.
- Checks: bun verify.ts passes route/vehicle/camera checks, chronological monotonic history, local-visit count and Flaticon PNG signatures. Render and decode evidence recorded after output completion.

### Revision 3 verification completed
- `bun verify.ts`: exit 0, route/mode/chronology/local-visit/asset assertions pass.
- `bunx remotion render entry.tsx WingsGoJapan wingsgo-japan-demo-v3.mp4 --codec=h264 --crf=20 --concurrency=2`: exit 0, 2160 frames.
- `ffprobe`: H.264, 1280×720, 30fps, 72.000 seconds, 7,020,073 bytes.
- `ffmpeg -v error -i wingsgo-japan-demo-v3.mp4 -f null -`: exit 0, no decode errors.
- Reviewed all nine midpoint scenes in review-v3.jpg and inspected the Kyoto full-size frame. Focus map has completed/future legs; inset and local schematics stay visible.
- Not checked: actual street/rail geometry, attraction GPS, narration, or playback on physical mobile devices. Local schematic timing is illustrative, not scheduled arrival times.

## Revision 4 — restore image-led layout
- Output: wingsgo-japan-demo-v4.mp4.
- Restored large destination imagery as a full-height right background, with a left gradient, title on the upper left and a single route map on the lower left.
- Removed the bottom-right tour overview from the composition. Route map is 680×310, larger than the original 535×212.
- Retained v3 chronological solid/dashed routes, camera transitions, Flaticon vehicles and source/conditional notes. Local visit information is a compact text line, with the next day stated over the photo.
- Change limited to composition layout and responsive SVG sizing. Source photos remain photographs with gentle motion, not newly sourced footage.
- `bun verify.ts` exit 0 before render; no CMS or production changes.

## Revision 5 — kinetic word captions
- Output: wingsgo-japan-demo-v5.mp4. Layout and route animation retained from v4.
- Replaced the static route description with three short subtitle phrases per scene. Words highlight sequentially in mint and enlarge up to 1.2 times the 33px base size, while the phrase remains visible for context.
- Timing follows weighted word length and punctuation across each eight-second scene. No voice or TTS added.
- Conditional weather, Akihabara availability and unspecified Shinkansen stations remain explicit.
- `bun verify-captions.ts`: exit 0; all nine timelines reach every word, with contiguous timing, correct grouping and conditional wording.
- `bun verify.ts`: exit 0; existing route, transport, camera and asset checks pass.
- `bunx remotion still entry.tsx WingsGoJapan preview-v5.png --frame=1030`: exit 0; inspected full-size caption placement and active-word sizing.
- Render: `bunx remotion render entry.tsx WingsGoJapan wingsgo-japan-demo-v5.mp4 --codec=h264 --crf=20 --concurrency=2`.
- Final verification (2026-11-06): render exit 0, 2160 frames; ffprobe reports 72.000 seconds and 21,764,756 bytes.
- `ffmpeg -v error -i wingsgo-japan-demo-v5.mp4 -f null -`: exit 0, no decode errors.
- Inspected all nine scene samples from the exported MP4 in review-v5.jpg: captions remain inside the panel, with visible active-word emphasis and no overlap with the route map.
- Not checked on physical mobile devices. Subtitle timing is manually paced without narration.
