import React from 'react';
import {
  AbsoluteFill,
  Composition,
  Img,
  interpolate,
  registerRoot,
  staticFile,
  useCurrentFrame,
} from 'remotion';
import geography from './geography.json';
import { buildCaptionWords } from './captions';

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;
const SCENE = 240;

const icons = {
  bus: 'flaticon-bus.png',
  train: 'flaticon-train.png',
  plane: 'flaticon-plane.png',
  walk: '', boat: '', car: '', taxi: '', motorbike: '', bicycle: '', ferry: '', metro: '', tram: '', van: '',
} as const;

type Mode = keyof typeof icons;
const transportNames: Record<Mode,string> = {
  plane:'Máy bay', train:'Tàu hỏa', bus:'Xe khách', car:'Ô tô', taxi:'Taxi', motorbike:'Xe máy',
  bicycle:'Xe đạp', walk:'Đi bộ', boat:'Thuyền', ferry:'Phà', metro:'Metro', tram:'Tàu điện', van:'Xe van',
};
type Place = {name: string; lat: number; lon: number};
type Leg = {
  from: Place;
  to: Place;
  mode: Mode;
  quote: string;
  condition: string | null;
  day?: string;
  imageCredit?: string;
  via?: Place[];
  sceneTitle?: string;
  subtitle?: string;
  visits?: string;
  phrases?: string[];
  overview?: boolean;
  image?: string;
};
type Props = {manifest: {title: string; legs: Leg[]}};
type Point = [number, number];

// Add only rights-cleared local assets here. Unlisted paths use the map.
const localPhotos = new Set(['fuji.jpg','kobe.jpg','kyoto.webp','osaka.webp','tokyo.jpg','train.jpg']);

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object in the tour manifest.');
  }
  return value as Record<string, unknown>;
}

function text(value: unknown, limit: number, allowEmpty = false): string {
  if (
    typeof value !== 'string' ||
    value.length > limit ||
    /[<>\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value) ||
    (!allowEmpty && !value.trim())
  ) {
    throw new Error('Invalid text in the tour manifest.');
  }
  return value;
}

function coordinate(value: unknown, limit: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > limit) {
    throw new Error('Invalid tour coordinates.');
  }
  return value;
}

function place(value: unknown): Place {
  const input = record(value);
  return {
    name: text(input.name, 100),
    lat: coordinate(input.lat, 90),
    lon: coordinate(input.lon, 180),
  };
}

function validate(value: unknown): Props['manifest'] {
  const input = record(value);
  if (!Array.isArray(input.legs) || !input.legs.length) {
    throw new Error('The tour manifest needs at least one leg.');
  }
  const legs = input.legs.map((value): Leg => {
    const leg = record(value);
    if (typeof leg.mode !== 'string' || !Object.prototype.hasOwnProperty.call(icons, leg.mode)) {
      throw new Error('Invalid tour transport mode.');
    }
    let image: string | undefined;
    if (leg.image !== undefined) {
      if (
        typeof leg.image !== 'string' ||
        !/^(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:avif|webp|png|jpe?g)$/i.test(leg.image) ||
        /\s/u.test(leg.image)
      ) {
        throw new Error('Invalid local tour image path.');
      }
      if (localPhotos.has(leg.image) && leg.imageCredit) image = leg.image;
    }
    return {
      from: place(leg.from),
      to: place(leg.to),
      mode: leg.mode as Mode,
      quote: text(leg.quote, 280, true),
      condition: leg.condition === null ? null : text(leg.condition, 160),
      day: leg.day ? text(leg.day, 48) : undefined,
      imageCredit: image ? text(leg.imageCredit, 120) : undefined,
      via: Array.isArray(leg.via) ? leg.via.map(place) : [],
      sceneTitle: leg.sceneTitle ? text(leg.sceneTitle,160) : undefined,
      subtitle: leg.subtitle ? text(leg.subtitle,240) : undefined,
      visits: leg.visits ? text(leg.visits,250) : undefined,
      phrases: Array.isArray(leg.phrases) ? leg.phrases.map(phrase => text(phrase,180)) : undefined,
      overview: leg.overview === true,
      image,
    };
  });
  return {title: text(input.title, 120), legs};
}

const wrap = (lon: number) => ((lon + 180) % 360 + 360) % 360 - 180;
const polygons = geography.flatMap(feature => feature.geometry.type === 'Polygon'
  ? feature.geometry.coordinates
  : feature.geometry.coordinates.flat()) as Point[][];

function point(place: Place): Point {
  return [place.lon, place.lat];
}

function projectLeg(leg: Leg, center: number): Point[] {
  return unwrap([leg.from,...(leg.via ?? []),leg.to].map(point),center);
}

function unwrap(ring: Point[], center: number): Point[] {
  let longitude = center;
  return ring.map(([lon, lat]) => {
    longitude += wrap(lon - longitude);
    return [longitude, lat];
  });
}

function TourMap({
  legs,
  index,
  progress,
}: {
  legs: Leg[];
  index: number;
  progress: number;
}) {
  const leg = legs[index];
  const route = projectLeg(leg,leg.from.lon);
  const horizontal = route.map(pair=>pair[0]);
  const vertical = route.map(pair=>pair[1]);
  const west = Math.min(...horizontal);
  const east = Math.max(...horizontal);
  const south = Math.min(...vertical);
  const north = Math.max(...vertical);
  const center = (east+west)/2;
  const latitude = (north+south)/2;
  const longitudeScale = Math.max(0.02,Math.cos(latitude*Math.PI/180));
  const mapWidth = 680;
  const mapHeight = 310;
  const scale = Math.min(
    850,
    mapWidth * 0.72 / Math.max(0.2, (east-west)*longitudeScale),
    mapHeight * 0.67 / Math.max(0.2, north-south),
  );
  const project = ([lon, lat]: Point, offset = 0): Point => [
    mapWidth / 2 + (lon + offset - center) * scale * longitudeScale,
    mapHeight / 2 - (lat - latitude) * scale,
  ];
  const path = (points: Point[], offset: number) =>
    points.map((p, i) => `${i ? 'L' : 'M'}${project(p, offset).map(n => n.toFixed(2)).join(',')}`).join(' ');
  const coordinates = projectLeg(leg, center).map(p => project(p));
  const lengths = coordinates.slice(1).map((end,index) =>
    Math.hypot(end[0]-coordinates[index][0],end[1]-coordinates[index][1]));
  let distance = progress * lengths.reduce((sum,length) => sum + length,0);
  let segment = 0;
  while (segment < lengths.length - 1 && distance > lengths[segment]) {
    distance -= lengths[segment++];
  }
  const start = coordinates[segment];
  const end = coordinates[segment+1];
  const ratio = lengths[segment] ? distance / lengths[segment] : 0;
  const vehicleX = start[0] + (end[0] - start[0]) * ratio;
  const vehicleY = start[1] + (end[1] - start[1]) * ratio;
  return (
    <div style={{position: 'relative', width: mapWidth, height: mapHeight, overflow: 'hidden', borderRadius: 22, background: 'radial-gradient(ellipse at 48% 42%, #153c50, #081d31 86%)', border: '1px solid #416075'}}>
      <svg width={mapWidth} height={mapHeight} viewBox={`0 0 ${mapWidth} ${mapHeight}`}>
        <defs>
          <pattern id="map-grid" width="36" height="36" patternUnits="userSpaceOnUse">
            <path d="M36 0H0V36" fill="none" stroke="#9bc5da" strokeOpacity=".14" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#map-grid)" />
        {polygons.flatMap((ring, i) => {
          if (ring.length < 3) return [];
          const coordinates = unwrap(ring, center);
          return [-360, 0, 360].map(offset => (
            <path key={`${i}/${offset}`} d={`${path(coordinates, offset)} Z`} fill="#285166" stroke="#63889a" strokeWidth={1} />
          ));
        })}
        {legs.flatMap((route, i) => {
          if (i === index || route.overview || (route.mode==='plane' && leg.mode!=='plane')) return [];
          return [-360, 0, 360].map(offset => (
            <path key={`${i}/${offset}`} d={path(projectLeg(route, center), offset)} fill="none" stroke={i < index ? '#70d3be' : '#bed3e2'} strokeWidth={i < index ? 3 : 2} strokeOpacity={0.72} strokeDasharray={i > index ? '7 8' : undefined} />
          ));
        })}
        <path d={path(projectLeg(leg, center), 0)} stroke="#ffe2a0" strokeWidth={3} strokeDasharray="6 7" fill="none" />
        <polyline points={[...coordinates.slice(0,segment+1),[vehicleX,vehicleY]].map(pair=>pair.join(',')).join(' ')}
          fill="none" stroke="#83f5cc" strokeWidth={5} strokeLinecap="round" />
        {[leg.from,...(leg.via ?? []),leg.to].map((location, i) => {
          const [x, y] = project([center + wrap(point(location)[0] - center), location.lat]);
          return <g key={i}><circle cx={x} cy={y} r={7} fill="#90efce" stroke="#10313e" strokeWidth={3} />
            <text x={x} y={y + (i ? 30 : -19)} textAnchor="middle" fill="white" stroke="#10313e" strokeWidth={4}
              paintOrder="stroke" fontSize={17}>{location.name}</text></g>;
        })}
      </svg>
      {leg.overview ? null : !icons[leg.mode] ? <span aria-label={leg.mode} style={{position:'absolute',left:vehicleX,top:vehicleY,
        transform:'translate(-50%,-50%)',background:'white',color:'#10313e',padding:'4px 9px',borderRadius:16}}>
        {transportNames[leg.mode]}</span> : <Img src={staticFile(icons[leg.mode])} alt={leg.mode} style={{
        position: 'absolute',
        left: vehicleX,
        top: vehicleY,
        width: 46,
        height: 46,
        objectFit: 'contain',
        padding:6,
        borderRadius:'50%',
        background:'white',
        border:'2px solid #83f5cc',
        transform: `translate(-50%, -50%) rotate(${leg.mode === 'plane' ? Math.atan2(end[1]-start[1],end[0]-start[0])*180/Math.PI+15 : 0}deg)`,
        filter: 'drop-shadow(0 3px 6px #061421)',
      }} />}
    </div>
  );
}

function Caption({
  value,
  max,
  min,
  width,
  height,
  weight = 700,
}: {
  value: string;
  max: number;
  min: number;
  width: number;
  height: number;
  weight?: number;
}) {
  const context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
  const characters = Array.from(value.replace(/\s+/gu, ' ').trim());
  let size = max;
  for (; size > min; size--) {
    if (context) context.font = `${weight} ${size}px Arial`;
    let lines = 1;
    let used = 0;
    let word = '';
    for (const character of [...characters, ' ']) {
      if (character !== ' ') {
        word += character;
        continue;
      }
      const measure = (s: string) => context?.measureText(s).width ?? Array.from(s).length * size;
      const advance = measure(word);
      const gap = used ? measure(' ') : 0;
      if (used + gap + advance <= width - 4) {
        used += gap + advance;
      } else {
        if (used) lines++;
        const rows = Math.max(1, Math.ceil(advance / (width - 8)));
        lines += rows - 1;
        used = advance / rows;
      }
      word = '';
    }
    if (lines * size * 1.18 <= height) break;
  }
  return <div style={{width, fontSize: size, fontWeight: weight, lineHeight: 1.18, whiteSpace:'pre-line', overflowWrap: 'anywhere'}}>{value}</div>;
}

export const WingsGoTour: React.FC<Props> = ({manifest}) => {
  const frame = useCurrentFrame();
  if (!manifest.legs.length) return <AbsoluteFill style={{background: '#0a1a2b'}} />;
  const index = Math.min(manifest.legs.length - 1, Math.floor(frame / SCENE));
  const local = frame - index * SCENE;
  const leg = manifest.legs[index];
  const progress = interpolate(local, [12, 216], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const entry = interpolate(local, [0, 13], [0, 1], {extrapolateRight: 'clamp'});
  const words = leg.quote.trim().split(/\s+/u);
  const phrases = leg.phrases?.length ? leg.phrases : words.reduce<string[]>((groups,word,index) => {
    if (index % 6 === 0) groups.push(word);
    else groups[groups.length-1] += ' ' + word;
    return groups;
  },[]);
  const timeline = buildCaptionWords(phrases);
  const active = timeline.find(word => local < word.end) ?? timeline[timeline.length-1];
  const next = manifest.legs[index + 1];
  return (
    <AbsoluteFill style={{background:'#071a27',fontFamily:'Segoe UI, Arial, sans-serif',color:'#fff'}}>
      <AbsoluteFill style={{left:425,width:855,overflow:'hidden',opacity:entry}}>
        {leg.image && <Img src={staticFile(leg.image)} style={{width:'100%',height:'100%',objectFit:'cover',transform:`scale(${1.03+local/5000})`}} />}
        <AbsoluteFill style={{background:leg.image
          ? 'linear-gradient(90deg,#071a27 0%,rgba(7,26,39,.75) 12%,transparent 52%),linear-gradient(0deg,rgba(7,26,39,.96),transparent 65%)'
          : 'radial-gradient(at 100% 10%,#265261,transparent)'}} />
      </AbsoluteFill>
      <div style={{position:'absolute',left:48,top:34,fontSize:26,fontWeight:800}}>Wings<span style={{color:'#80dfbf'}}>Go</span></div>
      <div style={{position:'absolute',left:48,top:112,width:940,opacity:entry}}>
        <div style={{fontSize:13,color:'#8ce8c7',letterSpacing:3,marginBottom:17}}>
          {leg.day?.includes('·') ? leg.day : `${leg.day ?? 'Chặng ' + (index+1)} · ${transportNames[leg.mode]}`}
        </div>
        <Caption value={(leg.sceneTitle ?? `${leg.from.name} → ${leg.to.name}`).replace(' → ','\n→ ')} max={leg.overview ? 39 : 51} min={28} width={690} height={120}/>
      </div>
      <div style={{position:'absolute',left:48,top:265,color:'#e1edef'}}>
        <Caption value={leg.subtitle ?? manifest.title} max={23} min={16} width={1130} height={56}/>
      </div>
      <div style={{position:'absolute',left:48,top:331,width:680,height:310}}>
        <TourMap legs={manifest.legs} index={index} progress={progress}/>
      </div>
      <div style={{position:'absolute',left:752,right:35,top:392,height:170,padding:20,
        border:'1px solid #355565',borderRadius:18,background:'rgba(4,19,29,.8)'}}>
        <div style={{fontSize:11,letterSpacing:2.5,color:'#a0cfc6'}}>HÀNH TRÌNH · CHỮ CHẠY</div>
        <div style={{marginTop:22,fontWeight:700,fontSize:32,lineHeight:1.4,textAlign:'center'}}>
          {timeline.filter(word=>word.phraseIndex===active.phraseIndex).map(word =>
            <span key={word.start} style={{color:word===active ? '#95ffcf' : '#fff'}}>{word.text} </span>)}
        </div>
      </div>
      <div style={{position:'absolute',left:766,right:45,bottom:100,fontSize:15,color:'#bdd7df'}}>
        {leg.condition ?? (next ? `Chặng tiếp theo: ${next.to.name}` : '')}
      </div>
      {leg.visits && <div style={{position:'absolute',left:48,top:647,color:'#b4cdd5',fontSize:12}}>{leg.visits}</div>}
      <div style={{position:'absolute',left:48,right:48,bottom:43,display:'flex',gap:7}}>
        {manifest.legs.map((_,position) => <div key={position} style={{height:3,flex:1,background:'#39515c'}}>
          <div style={{height:3,width:`${position < index ? 100 : position === index ? progress*100 : 0}%`,background:'#87e6c6'}} />
        </div>)}
      </div>
      <div style={{position:'absolute',left:48,bottom:17,fontSize:10,color:'#9db3bb'}}>
        WingsGo · GeoNames / Natural Earth · Icons designed by Mihimihi &amp; Magnific from Flaticon.com · Tuyến minh họa {leg.imageCredit && `· Ảnh: ${leg.imageCredit}`}
      </div>
      <div style={{position:'absolute',right:48,bottom:17,color:'#9db3bb'}}>{index+1} / {manifest.legs.length}</div>
    </AbsoluteFill>
  );
};

export const Root: React.FC = () => (
  <Composition
    id="WingsGoTour"
    component={WingsGoTour}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={SCENE}
    defaultProps={{manifest: {title: '', legs: []}}}
    calculateMetadata={({props}) => {
      if (props.manifest?.title === '' && Array.isArray(props.manifest.legs) && !props.manifest.legs.length) {
        return {durationInFrames: SCENE};
      }
      const manifest = validate(props.manifest);
      return {durationInFrames: manifest.legs.length * SCENE, props: {manifest}};
    }}
  />
);

registerRoot(Root);
