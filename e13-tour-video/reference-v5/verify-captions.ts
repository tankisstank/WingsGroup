import {strict as assert} from 'node:assert';
import {captionAt, captionPhrases, captionTimelines} from './captions';
import {scenes} from './routes';

assert.equal(captionPhrases.length, scenes.length);
for (let sceneIndex = 0; sceneIndex < scenes.length; sceneIndex++) {
  const timeline = captionTimelines[sceneIndex];
  assert.equal(timeline.map(word => word.text).join(' '), captionPhrases[sceneIndex].join(' '));
  const seen = new Set<number>();
  for (let frame = 0; frame < 240; frame++) {
    const state = captionAt(sceneIndex, frame);
    assert(state.words.includes(state.active));
    assert(state.progress >= 0 && state.progress <= 1);
    seen.add(state.active.start);
  }
  assert.equal(seen.size, timeline.length, `All words must be visible: scene ${sceneIndex}`);
  for (let wordIndex = 0; wordIndex < timeline.length; wordIndex++) {
    const word = timeline[wordIndex];
    assert(word.end > word.start);
    assert.equal(captionAt(sceneIndex, word.start).active.start, word.start);
    if (wordIndex > 0) assert.equal(timeline[wordIndex - 1].end, word.start);
  }
  assert(timeline[timeline.length - 1].end <= 230);
}
assert(captionPhrases[6].join(' ').includes('nếu thời tiết cho phép'));
assert(captionPhrases[7].join(' ').includes('nếu còn thời gian'));
console.log('PASS: 9 subtitle timelines, every word reached, contiguous timing, phrase grouping, conditional wording');
