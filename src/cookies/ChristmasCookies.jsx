import React from 'react';
import stocking from './stocking.webp';
import candyCane from './candy-cane.webp';
import gingerbread from './gingerbread.webp';
import tree from './tree.webp';
import star from './star.webp';
import './cookies.css';

// Use the same artwork for play, decorations and match effects.
export const COOKIES = {
  stocking: { name: 'Christmas stocking', src: stocking },
  candyCane: { name: 'Candy cane', src: candyCane },
  gingerbread: { name: 'Gingerbread man', src: gingerbread },
  tree: { name: 'Christmas tree', src: tree },
  star: { name: 'Golden star', src: star }
};

export function Cookie({ type, className = '', style }) {
  return (
    <img
      alt=""
      className={`cookie-art ${className}`}
      draggable={false}
      src={COOKIES[type].src}
      style={style}
    />
  );
}

const background = [
  { type: 'stocking', top: '9%', left: '6%', size: 118, angle: -22 },
  { type: 'gingerbread', top: '13%', right: '7%', size: 112, angle: 19 },
  { type: 'star', top: '44%', left: '2%', size: 80, angle: 18 },
  { type: 'tree', bottom: '9%', right: '7%', size: 128, angle: 12 },
  { type: 'candyCane', bottom: '16%', left: '10%', size: 108, angle: -12 },
  { type: 'star', top: '49%', right: '3%', size: 74, angle: -20 }
];

const falling = [
  { left: '10%', delay: 0, duration: 7, type: 'stocking', size: 28 },
  { left: '28%', delay: 2.5, duration: 8, type: 'star', size: 24 },
  { left: '48%', delay: 1.2, duration: 6.5, type: 'tree', size: 30 },
  { left: '68%', delay: 3.5, duration: 7.5, type: 'candyCane', size: 26 },
  { left: '85%', delay: 0.8, duration: 8.5, type: 'gingerbread', size: 26 },
  { left: '38%', delay: 4.5, duration: 7, type: 'stocking', size: 25 },
  { left: '78%', delay: 5, duration: 6.8, type: 'star', size: 27 },
  { left: '18%', delay: 3, duration: 8, type: 'tree', size: 23 }
];

export function BackgroundCookies({ confetti }) {
  return (
    <>
      {background.map(({ type, size, angle, ...position }, i) => (
        <Cookie key={i} type={type} className="backdrop-cookie" style={{
          ...position, '--size': `${size}px`, transform: `rotate(${angle}deg)`
        }} />
      ))}
      {falling.map(({ type, size, left, duration, delay }, i) => (
        <Cookie key={i} type={type} className="falling-cookie" style={{
          left, width: size, height: size,
          animation: `cookieFallBg ${duration}s linear ${delay}s infinite`
        }} />
      ))}
      {confetti.map(({ id, type, size, left, duration, delay, drift, rotate }) => (
        <Cookie key={id} type={type} className="confetti-cookie" style={{
          left: left + '%', width: size, height: size,
          animation: `confettiFall ${duration}s ease-in ${delay}s forwards`,
          '--drift': drift + 'px', '--rot': rotate + 'deg'
        }} />
      ))}
    </>
  );
}
