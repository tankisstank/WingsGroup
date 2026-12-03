import React from 'react';
import {staticFile} from 'remotion';
import geography from './geography.json';
import {cameraFor, places, project, sampleRoute, scenes} from './routes';
import {arrivalScenes, contextKeys, dayLabels, japanRoute, pathFor, tourRoute} from './itinerary';

const mapPaths = geography.map(feature => {
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  return polygons.map(polygon => polygon.map(ring => ring.map((coordinate, index) => {
    const [horizontal, vertical] = project({name: '', lon: coordinate[0], lat: coordinate[1]});
    return `${index === 0 ? 'M' : 'L'}${horizontal},${vertical}`;
  }).join(' ') + ' Z').join(' ')).join(' ');
});
const blend = (start: number, end: number, progress: number) => start + (end - start) * progress;

export const TourMap = ({sceneIndex, progress, transition, mini = false}: {
  sceneIndex: number;
  progress: number;
  transition: number;
  mini?: boolean;
}) => {
  const scene = scenes[sceneIndex];
  const previousCamera = cameraFor(sceneIndex === 1 ? japanRoute : contextKeys(Math.max(0, sceneIndex - 1)));
  const nextCamera = cameraFor(sceneIndex === 0 || mini ? japanRoute : contextKeys(sceneIndex));
  const centerX = mini ? nextCamera.x : blend(previousCamera.x, nextCamera.x, transition);
  const centerY = mini ? nextCamera.y : blend(previousCamera.y, nextCamera.y, transition);
  const scale = mini ? nextCamera.scale : Math.exp(blend(Math.log(previousCamera.scale), Math.log(nextCamera.scale), transition));
  const originY = mini ? 185 : 205;
  const height = mini ? 370 : 390;
  const visibleKeys = mini ? japanRoute : sceneIndex === 0 ? japanRoute : contextKeys(sceneIndex);
  const vehicle = sampleRoute(scene.route, progress);
  const vehicleX = 380 + (vehicle.x - centerX) * scale;
  const vehicleY = originY + (vehicle.y - centerY) * scale;
  const keysWithLabels = mini || sceneIndex === 0 ? ['kobe', 'kyoto', 'fuji', 'tokyo', 'narita'] : visibleKeys;
  return <svg width={mini ? 380 : 760} height={mini ? 185 : 390} viewBox={`0 0 760 ${height}`} style={{display: 'block', width: '100%', height: '100%'}}>
    <rect width="760" height={height} fill="#10313e" />
    <g transform={`translate(380 ${originY}) scale(${scale}) translate(${-centerX} ${-centerY})`}>
      {mapPaths.map((path, index) => <path key={index} d={path} fill="#2c5862" stroke="#58838a" strokeWidth={0.7 / scale} />)}
      {tourRoute.slice(0, -1).map((key, index) => {
        if ((index === 0 || index === 8) && (mini || scene.mode !== 'plane' || sceneIndex === 0)) return null;
        const completed = arrivalScenes[index] < sceneIndex;
        return <path key={index} d={pathFor([key, tourRoute[index + 1]])} fill="none" stroke={completed ? '#83f5cc' : '#c4d0d4'} strokeWidth={(mini ? 4 : 3) / scale} strokeDasharray={completed ? undefined : `${8 / scale} ${8 / scale}`} opacity={completed ? 0.9 : 0.65} />;
      })}
      {sceneIndex > 6 && <path d={pathFor(scenes[6].route)} fill="none" stroke="#83f5cc" strokeWidth={3 / scale} />}
      {sceneIndex > 0 && <path d={pathFor(scene.route)} fill="none" stroke="#d0dce0" strokeWidth={3 / scale} strokeDasharray={`${8 / scale} ${8 / scale}`} />}
      {sceneIndex > 0 && <path d={pathFor(scene.route)} pathLength="1" fill="none" stroke="#83f5cc" strokeWidth={6 / scale} strokeDasharray="1" strokeDashoffset={1 - progress} />}
    </g>
    {keysWithLabels.map((key, index) => {
      const point = project(places[key]);
      const screenX = 380 + (point[0] - centerX) * scale;
      const screenY = originY + (point[1] - centerY) * scale;
      const nearby = keysWithLabels.some(otherKey => {
        if (otherKey === key) return false;
        const otherPoint = project(places[otherKey]);
        return Math.hypot(point[0] - otherPoint[0], point[1] - otherPoint[1]) * scale < 135;
      });
      const offsetY = nearby ? (index % 2 === 0 ? 38 : -33) : -18;
      const arrivalIndex = tourRoute.indexOf(key) - 1;
      const isFuture = arrivalIndex >= 0 && arrivalScenes[arrivalIndex] > sceneIndex;
      return <g key={key} transform={`translate(${screenX} ${screenY})`}>
        <circle r={mini ? 7 : 8} fill={isFuture ? '#10313e' : '#90efce'} stroke={isFuture ? '#d0dce0' : '#10313e'} strokeWidth="3" />
        <text x={screenX > 420 ? -13 : 13} y={offsetY} textAnchor={screenX > 420 ? 'end' : 'start'} fontSize={mini ? 22 : 18} fontWeight="700" fill={isFuture ? '#d0dce0' : '#fff'} stroke="#10313e" strokeWidth="5" paintOrder="stroke">{places[key].name}{mini && dayLabels[key] ? ` · ${dayLabels[key]}` : ''}</text>
      </g>;
    })}
    {sceneIndex > 0 && <g transform={`translate(${vehicleX} ${vehicleY})`} opacity={transition}>
      <circle r={mini ? 20 : 31} fill="#f8fffe" stroke="#83f5cc" strokeWidth="3" />
      <g transform={scene.mode === 'plane' ? `rotate(${vehicle.angle + 15})` : undefined}>
        <image href={staticFile(`flaticon-${scene.mode}.png`)} x={mini ? -14 : -23} y={mini ? -14 : -23} width={mini ? 28 : 46} height={mini ? 28 : 46} />
      </g>
    </g>}
    {!mini && <g>
      <rect x="14" y="13" width="307" height="34" rx="17" fill="#071e2b" />
      <path d="M30 30 H67" stroke="#83f5cc" strokeWidth="4" />
      <text x="76" y="35" fill="#d5eee5" fontSize="13">Đã đi</text>
      <path d="M148 30 H185" stroke="#c4d0d4" strokeWidth="3" strokeDasharray="6 5" />
      <text x="195" y="35" fill="#d5eee5" fontSize="13">Sắp tới</text>
    </g>}
    {mini && <text x="18" y="29" fill="#a9dfd1" fontSize="20" fontWeight="700">TOÀN CẢNH NHẬT BẢN · N1 → N6</text>}
  </svg>;
};


