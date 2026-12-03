import {places, project, scenes} from './routes';

export const tourRoute = ['hanoi', 'kansai', 'kobe', 'osaka', 'kyoto', 'chubu', 'fuji', 'tokyo', 'narita', 'hanoi'];
export const arrivalScenes = [1, 2, 3, 4, 4, 5, 7, 7, 8];
export const japanRoute = tourRoute.slice(1, -1);
export const dayLabels: Record<string, string> = {
  kansai: 'N1',
  kobe: 'N2',
  osaka: 'N2',
  kyoto: 'N3',
  chubu: 'N3',
  fuji: 'N4',
  tokyo: 'N5',
  narita: 'N5–6',
};
export const localVisits = [
  ['Kansai', 'Kobe', 'Osaka', 'Kyoto', 'Phú Sĩ', 'Tokyo'],
  ['Nội Bài', 'Chuyến bay đêm', 'Sân bay Kansai'],
  ['Tháp cảng Kobe', 'Sake Hakutsuru'],
  ['Thành Osaka', 'Shinsaibashi'],
  ['Fushimi Inari', 'Kinkakuji', 'Toji / Kimono'],
  ['Di chuyển ô tô', 'Một chặng Shinkansen', 'Khu vực Phú Sĩ'],
  ['Trạm 5*', 'Kawaguchiko', 'Oshino Hakkai', 'Onsen'],
  ['Meiji Gaien', 'Sensoji', 'Ngắm Skytree', 'Akihabara*'],
  ['Khách sạn', 'Ô tô ra Narita', 'Bay về Nội Bài'],
];
export const nextDays = [
  'N1: Bay đi · N2–3: Kansai · N4: Phú Sĩ · N5–6: Tokyo & về',
  'Tiếp theo N2: Kobe → Osaka · N3: Kyoto',
  'Tiếp theo: Osaka · N3: Kyoto → Chubu',
  'Tiếp theo N3: Kyoto → Chubu · N4: Phú Sĩ',
  'Tiếp theo N4: Phú Sĩ · N5: Tokyo',
  'Tiếp theo: khám phá Phú Sĩ · N5: Tokyo',
  'Tiếp theo N5: Tokyo → Narita · N6: Hà Nội',
  'Tiếp theo N6: Narita → Hà Nội bằng máy bay',
  'Kết thúc hành trình 6 ngày · 5 đêm',
];
export const pathFor = (keys: readonly string[]) => keys.map((key, index) => {
  const point = project(places[key]);
  return `${index === 0 ? 'M' : 'L'}${point.join(',')}`;
}).join(' ');
export const completedScene = (sceneIndex: number, segmentScene: number) => segmentScene < sceneIndex;
export const contextKeys = (sceneIndex: number) => {
  const keys: string[] = [...scenes[sceneIndex].route];
  if (sceneIndex > 1 && sceneIndex < 8) {
    const lastKey = keys[keys.length - 1];
    const routeIndex = tourRoute.indexOf(lastKey);
    const nextKey = tourRoute[routeIndex + 1];
    if (nextKey && nextKey !== 'hanoi') keys.push(nextKey);
  }
  return [...new Set(keys)];
};
