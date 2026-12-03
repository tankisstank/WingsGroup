import {strict as assert} from 'node:assert';
import {cameraFor, places, project, sampleRoute, scenes} from './routes';
assert.equal(scenes[1].mode, 'plane');
assert.equal(scenes[8].mode, 'plane');
assert.equal(scenes[5].mode, 'train');
for (const index of [2, 3, 4, 6, 7]) {
  assert.equal(scenes[index].mode, 'bus');
}
for (const scene of scenes) {
  const camera = cameraFor(scene.route);
  for (const key of scene.route) {
    const point = project(places[key]);
    const horizontal = 380 + (point[0] - camera.x) * camera.scale;
    const vertical = 245 + (point[1] - camera.y) * camera.scale;
    assert(horizontal >= 110 && horizontal <= 650, scene.day);
    assert(vertical >= 85 && vertical <= 405, scene.day);
  }
  const start = sampleRoute(scene.route, 0);
  const end = sampleRoute(scene.route, 1);
  const expectedStart = project(places[scene.route[0]]);
  const expectedEnd = project(places[scene.route[scene.route.length - 1]]);
  assert(Math.hypot(start.x - expectedStart[0], start.y - expectedStart[1]) < 1e-8);
  assert(Math.hypot(end.x - expectedEnd[0], end.y - expectedEnd[1]) < 1e-8);
  for (let step = 0; step <= 100; step++) {
    const sample = sampleRoute(scene.route, step / 100);
    assert(Number.isFinite(sample.x + sample.y + sample.angle));
  }
}
assert(cameraFor(scenes[2].route).scale > cameraFor(scenes[1].route).scale * 10);
assert(cameraFor(scenes[6].route).scale > cameraFor(scenes[7].route).scale);
console.log('PASS: modes, 9 route endpoints, camera fit, 909 motion samples, regional/international zoom');

import {arrivalScenes, completedScene, contextKeys, localVisits, nextDays, tourRoute} from './itinerary';
assert.equal(arrivalScenes.length, tourRoute.length - 1);
assert.equal(localVisits.length, scenes.length);
assert.equal(nextDays.length, scenes.length);
for (let sceneIndex = 0; sceneIndex < scenes.length; sceneIndex++) {
  const completed = arrivalScenes.filter(arrival => completedScene(sceneIndex, arrival));
  if (sceneIndex > 0) {
    const previousCompleted = arrivalScenes.filter(arrival => completedScene(sceneIndex - 1, arrival));
    assert(completed.length >= previousCompleted.length);
  }
  for (const key of contextKeys(sceneIndex)) assert(places[key], key);
  assert(localVisits[sceneIndex].length >= 2);
}
assert.equal(completedScene(2, 1), true);
assert.equal(completedScene(2, 2), false);
assert.equal(completedScene(2, 7), false);
assert(contextKeys(2).includes('osaka'));
assert(contextKeys(3).includes('kyoto'));
for (const filename of ['flaticon-plane.png', 'flaticon-bus.png', 'flaticon-train.png']) {
  const bytes = await Bun.file(`public/${filename}`).bytes();
  assert.deepEqual([...bytes.slice(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
}
console.log('PASS: persistent past/future chronology, C/D route context, local visits, 3 Flaticon PNG assets');
