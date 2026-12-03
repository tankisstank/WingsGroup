import {captionPhrases} from './captions'
import {localVisits} from './itinerary'
import {places, scenes} from './routes'

// Reuse the editorial decisions in the original nine-scene fixture for visual regression.
const legs = scenes.map((scene,index) => {
  const route = scene.route.map(key => places[key])
  return {
    from: route[0], to: route[route.length-1], via: route.slice(1,-1),
    day: scene.day, sceneTitle: scene.title, subtitle: scene.sub, mode: scene.mode,
    overview: index === 0, condition: scene.detail, quote: captionPhrases[index].join(' '),
    phrases: captionPhrases[index], visits: localVisits[index].join(' → '),
    image: scene.image, imageCredit:'WingsGo',
  }
})
console.log(JSON.stringify({manifest:{title:'Nhật Bản',legs}}))
