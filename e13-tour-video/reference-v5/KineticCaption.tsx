import React from 'react';
import {interpolate} from 'remotion';
import {captionAt} from './captions';

export const KineticCaption = ({sceneIndex, frame}: {sceneIndex: number; frame: number}) => {
  const state = captionAt(sceneIndex, frame);
  const opacity = interpolate(frame, [0, 12, 229, 239], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <div style={{position: 'absolute', left: 752, right: 35, top: 392, minHeight: 190, padding: '22px 18px', borderRadius: 18, boxSizing: 'border-box', background: 'rgba(4,19,29,0.77)', border: '1px solid rgba(147,225,207,0.18)', opacity}}>
    <div style={{fontSize: 11, letterSpacing: 2.5, color: '#a0cfc6', marginBottom: 17}}>HÀNH TRÌNH · CHỮ CHẠY</div>
    <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'center', columnGap: 10, rowGap: 8, fontSize: 33, lineHeight: 1.45, fontWeight: 700, textAlign: 'center'}}>
      {state.words.map(word => {
        const active = word.start === state.active.start;
        const past = word.end <= state.active.start;
        const scale = active ? interpolate(state.progress, [0, 0.3, 1], [1.03, 1.2, 1.08]) : 1;
        return <span key={word.start} style={{display: 'inline-block', position: 'relative', transform: `scale(${scale})`, transformOrigin: 'center', color: active ? '#95ffcf' : past ? '#fff' : '#a9bbc4', textShadow: active ? '0 2px 16px rgba(105,255,193,.4)' : '0 2px 5px rgba(0,0,0,.75)', zIndex: active ? 1 : 0}}>{word.text}</span>;
      })}
    </div>
  </div>;
};
