import React from 'react';
import {AbsoluteFill, Composition, Img, interpolate, registerRoot, staticFile, useCurrentFrame} from 'remotion';
import {scenes} from './routes';
import {localVisits, nextDays} from './itinerary';
import {TourMap} from './TourMap';
import {KineticCaption} from './KineticCaption';

const SCENE = 240;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const smooth = (value: number) => value * value * (3 - 2 * value);

const JapanDemo = () => {
  const frame = useCurrentFrame();
  const index = Math.min(scenes.length - 1, Math.floor(frame / SCENE));
  const local = frame - index * SCENE;
  const scene = scenes[index];
  const transition = smooth(interpolate(local, [0, 62], [0, 1], clamp));
  const progress = smooth(interpolate(local, [65, 208], [0, 1], clamp));
  const fade = interpolate(local, [0, 15, SCENE - 14, SCENE], [0, 1, 1, 0], clamp);
  const title = index === 0 ? 'Nhật Bản\nMột hành trình, nhiều sắc màu' : scene.title.replace(' → ', '\n→ ');
  return <AbsoluteFill style={{background: '#071a27', fontFamily: 'Segoe UI, Arial, sans-serif', color: '#fff'}}>
    <AbsoluteFill style={{left: 425, width: 855, overflow: 'hidden', opacity: fade}}>
      <Img src={staticFile(scene.image)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.03 + local / 5000})`}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg,#071a27 0%,rgba(7,26,39,.75) 12%,transparent 52%),linear-gradient(0deg,rgba(7,26,39,.96),transparent 65%)'}} />
    </AbsoluteFill>
    <div style={{position: 'absolute', left: 48, top: 34, fontSize: 26, fontWeight: 800}}>Wings<span style={{color: '#80dfbf'}}>Go</span></div>
    <div style={{position: 'absolute', right: 40, top: 43, fontSize: 12, letterSpacing: 3, color: '#e4f1f3'}}>JAPAN / AUTUMN JOURNEY</div>
    <div style={{position: 'absolute', left: 48, top: 112, width: 690, opacity: fade}}>
      <div style={{fontSize: 13, color: '#8ce8c7', letterSpacing: 3, marginBottom: 17}}>{scene.day}</div>
      <div style={{fontSize: index === 0 ? 39 : 51, fontWeight: 700, lineHeight: 1.12, letterSpacing: -1.5, whiteSpace: 'pre-line'}}>{title}</div>
    </div>
    <div style={{position: 'absolute', left: 48, top: 273, width: 670, fontSize: 18, lineHeight: 1.5, color: '#e1edef', opacity: fade}}>{scene.sub}</div>
    <div style={{position: 'absolute', left: 48, top: 331, width: 680, height: 310, border: '1px solid #355565', borderRadius: 20, overflow: 'hidden', background: '#10313e'}}>
      <TourMap sceneIndex={index} progress={progress} transition={transition} />
    </div>
    <KineticCaption sceneIndex={index} frame={local} />
    <div style={{position: 'absolute', left: 766, right: 45, bottom: 99, fontSize: 12, lineHeight: 1.5, color: '#bdd7df', opacity: fade}}>{nextDays[index]}</div>
    <div style={{position: 'absolute', left: 48, top: 647, width: 1150, fontSize: 11, color: '#b4cdd5'}}>Trong ngày: {localVisits[index].join(' → ')} · Thứ tự minh họa · * Có điều kiện</div>
    <div style={{position: 'absolute', left: 48, right: 48, bottom: 43, display: 'flex', gap: 7}}>
      {scenes.map((item, itemIndex) => <div key={itemIndex} style={{height: 3, flex: 1, background: '#39515c'}}>
        <div style={{height: 3, width: `${itemIndex < index ? 100 : itemIndex === index ? local / SCENE * 100 : 0}%`, background: '#87e6c6'}} />
      </div>)}
    </div>
    <div style={{position: 'absolute', left: 48, bottom: 17, fontSize: 10, color: '#9db3bb'}}>DEMO · WingsGo / Natural Earth · Icons designed by Mihimihi & Magnific from Flaticon.com · Tuyến minh họa</div>
    <div style={{position: 'absolute', right: 48, bottom: 17, fontSize: 12, color: '#9db3bb'}}>0{index + 1} / 09</div>
  </AbsoluteFill>;
};
const Root = () => <Composition id="WingsGoJapan" component={JapanDemo} durationInFrames={SCENE * scenes.length} fps={30} width={1280} height={720} />;
registerRoot(Root);

