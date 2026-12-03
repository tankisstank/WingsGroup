export type Point = {name: string; lon: number; lat: number};
export type Mode = 'plane' | 'bus' | 'train';
export const places: Record<string, Point> = {
  hanoi: {name: 'Hà Nội / Nội Bài', lon: 105.807, lat: 21.221},
  kansai: {name: 'Kansai (Osaka)', lon: 135.244, lat: 34.435},
  kobe: {name: 'Kobe', lon: 135.195, lat: 34.69},
  osaka: {name: 'Osaka', lon: 135.502, lat: 34.694},
  kyoto: {name: 'Kyoto', lon: 135.768, lat: 35.011},
  chubu: {name: 'Chubu / Nagoya', lon: 136.906, lat: 35.181},
  fuji: {name: 'Khu vực Phú Sĩ', lon: 138.73, lat: 35.36},
  kawaguchi: {name: 'Kawaguchiko', lon: 138.755, lat: 35.517},
  oshino: {name: 'Oshino Hakkai', lon: 138.833, lat: 35.46},
  tokyo: {name: 'Tokyo', lon: 139.692, lat: 35.689},
  narita: {name: 'Narita', lon: 140.386, lat: 35.772},
};
export const scenes = [
  {day: 'HÀNH TRÌNH 6 NGÀY · 5 ĐÊM', title: 'Nhật Bản\nMột hành trình nhiều sắc màu', sub: 'Từ Kansai đến Tokyo', image: 'fuji.jpg', route: ['kansai', 'kobe', 'osaka', 'kyoto', 'chubu', 'fuji', 'tokyo', 'narita'], mode: 'bus', detail: 'Tổng quan các cụm điểm đến · Chi tiết phương tiện theo từng ngày'},
  {day: 'NGÀY 01 · MÁY BAY', title: 'Hà Nội → Osaka', sub: 'Bay đến sân bay Kansai', image: 'osaka.webp', route: ['hanoi', 'kansai'], mode: 'plane', detail: 'Nghỉ đêm trên máy bay · Điểm đầu và cuối là vị trí sân bay'},
  {day: 'NGÀY 02 · XE Ô TÔ', title: 'Kansai → Kobe', sub: 'Tháp cảng Kobe · Bảo tàng Sake Hakutsuru', image: 'kobe.jpg', route: ['kansai', 'kobe'], mode: 'bus', detail: 'Phóng gần vùng Kansai để thấy rõ chặng di chuyển'},
  {day: 'NGÀY 02 · XE Ô TÔ', title: 'Kobe → Osaka', sub: 'Thành Osaka (bên ngoài) · Shinsaibashi', image: 'osaka.webp', route: ['kobe', 'osaka'], mode: 'bus', detail: 'Nghỉ đêm tại Kyoto hoặc Osaka theo chương trình'},
  {day: 'NGÀY 03 · XE Ô TÔ', title: 'Khám phá Kyoto', sub: 'Fushimi Inari · Kinkakuji · Kimono tại Toji', image: 'kyoto.webp', route: ['osaka', 'kyoto', 'chubu'], mode: 'bus', detail: 'Sau Kyoto: về Chubu · Điểm xuất phát lưu trú là minh họa'},
  {day: 'NGÀY 04 · Ô TÔ + SHINKANSEN', title: 'Chubu → Phú Sĩ', sub: 'Có trải nghiệm một chặng tàu cao tốc', image: 'train.jpg', route: ['chubu', 'fuji'], mode: 'train', detail: 'Icon tàu minh họa trải nghiệm · Chưa xác định ga lên / xuống'},
  {day: 'NGÀY 04 · XE Ô TÔ', title: 'Miền Phú Sĩ', sub: 'Kawaguchiko · Oshino Hakkai · Onsen', image: 'fuji.jpg', route: ['fuji', 'kawaguchi', 'oshino'], mode: 'bus', detail: 'Trạm 5 nếu thời tiết cho phép · Tuyến nội vùng minh họa'},
  {day: 'NGÀY 05 · XE Ô TÔ', title: 'Phú Sĩ → Tokyo', sub: 'Meiji Jingu Gaien · Sensoji · Ngắm Skytree', image: 'tokyo.jpg', route: ['fuji', 'tokyo', 'narita'], mode: 'bus', detail: 'Akihabara nếu còn thời gian · Nghỉ đêm khu vực Narita'},
  {day: 'NGÀY 06 · MÁY BAY', title: 'Narita → Hà Nội', sub: 'Tạm biệt Nhật Bản, hẹn hành trình mới', image: 'fuji.jpg', route: ['narita', 'hanoi'], mode: 'plane', detail: 'Di chuyển ra sân bay bằng ô tô trước chuyến bay về Hà Nội'},
] as const;
export const project = (point: Point) => [point.lon * Math.cos(35 * Math.PI / 180), -point.lat];
export const cameraFor = (keys: readonly string[]) => {
  const points = keys.map(key => project(places[key]));
  const horizontal = points.map(point => point[0]);
  const vertical = points.map(point => point[1]);
  const minX = Math.min(...horizontal);
  const maxX = Math.max(...horizontal);
  const minY = Math.min(...vertical);
  const maxY = Math.max(...vertical);
  const scale = Math.min(530 / Math.max(maxX - minX, 0.2), 310 / Math.max(maxY - minY, 0.2), 850);
  return {x: (minX + maxX) / 2, y: (minY + maxY) / 2, scale};
};
export const sampleRoute = (keys: readonly string[], progress: number) => {
  const points = keys.map(key => project(places[key]));
  const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]));
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let distance = Math.min(1, Math.max(0, progress)) * total;
  for (let index = 0; index < lengths.length; index++) {
    if (distance <= lengths[index] || index === lengths.length - 1) {
      const ratio = distance / lengths[index];
      const start = points[index];
      const end = points[index + 1];
      return {x: start[0] + (end[0] - start[0]) * ratio, y: start[1] + (end[1] - start[1]) * ratio, angle: Math.atan2(end[1] - start[1], end[0] - start[0]) * 180 / Math.PI};
    }
    distance -= lengths[index];
  }
  throw new Error('Route requires two distinct points');
};
