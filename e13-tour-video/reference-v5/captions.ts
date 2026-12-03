export const captionPhrases = [
  ['Khám phá Nhật Bản,', 'từ Kansai đến Tokyo,', 'qua Kyoto và miền Phú Sĩ.'],
  ['Từ Hà Nội, bay đến Kansai.', 'Nghỉ đêm trên máy bay,', 'bắt đầu hành trình Nhật Bản.'],
  ['Đến thành phố cảng Kobe.', 'Ghé Tháp cảng Kobe', 'và Bảo tàng Sake Hakutsuru.'],
  ['Từ Kobe, trở lại Osaka.', 'Chụp ảnh bên ngoài thành,', 'rồi khám phá phố Shinsaibashi.'],
  ['Khám phá cố đô Kyoto.', 'Fushimi Inari, Kinkakuji,', 'trải nghiệm Kimono tại Toji.'],
  ['Từ Chubu hướng về Phú Sĩ.', 'Có trải nghiệm một chặng Shinkansen.', 'Ga lên, xuống chưa xác định.'],
  ['Kawaguchiko, Oshino Hakkai và Onsen.', 'Lên trạm dừng chân thứ năm', 'nếu thời tiết cho phép.'],
  ['Từ miền Phú Sĩ đến Tokyo.', 'Meiji Gaien, Sensoji và Skytree.', 'Akihabara nếu còn thời gian.'],
  ['Ô tô đưa đoàn ra Narita.', 'Bay về Hà Nội,', 'khép lại hành trình sáu ngày.'],
];
export type CaptionWord = {
  text: string;
  phraseIndex: number;
  start: number;
  end: number;
};
export const buildCaptionWords = (phrases: readonly string[], duration = 240): CaptionWord[] => {
  const words = phrases.flatMap((phrase, phraseIndex) => phrase.trim().split(/\s+/).map(text => ({text, phraseIndex})));
  if (words.length === 0 || duration < 60) throw new Error('Captions require words and at least 60 frames.');
  const weights = words.map(word => Math.min(1.4, Math.max(0.8, word.text.length / 5)) + (/[.,!?]$/.test(word.text) ? 0.55 : 0));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const startFrame = 12;
  const available = duration - 32;
  let elapsed = 0;
  return words.map((word, index) => {
    const start = startFrame + Math.round(elapsed / total * available);
    elapsed += weights[index];
    const end = startFrame + Math.round(elapsed / total * available);
    return {...word, start, end};
  });
};
export const captionTimelines = captionPhrases.map(phrases => buildCaptionWords(phrases));
export const captionAt = (sceneIndex: number, frame: number) => {
  const timeline = captionTimelines[sceneIndex];
  if (!timeline) throw new Error('Unknown caption scene.');
  const activeIndex = frame < timeline[0].start ? 0 : timeline.findIndex(word => frame < word.end);
  const safeIndex = activeIndex === -1 ? timeline.length - 1 : activeIndex;
  const active = timeline[safeIndex];
  return {
    active,
    words: timeline.filter(word => word.phraseIndex === active.phraseIndex),
    progress: Math.max(0, Math.min(1, (frame - active.start) / (active.end - active.start))),
  };
};
