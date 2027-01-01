import React, { useEffect, useRef } from 'react';

// Positions and velocities are measured in board widths, so a burst keeps its
// trajectory when the viewport changes. The canvas extends beyond the tray.
const candy = ['#e9274d', '#1686ec', '#09b966', '#ffb500', '#8e38ec', '#f654ac', '#00c6d6'];
const random = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = colors => colors[Math.floor(Math.random() * colors.length)];

function drawParticle(ctx, p, age) {
  const life = age / p.life;
  const x = p.x + p.vx * age + 0.012 * Math.sin(6 * age + p.angle);
  const y = p.y + p.vy * age + 0.74 * age * age;
  const r = p.radius;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, (1 - life) * 4, age * 22);
  if (p.kind === 'glint') {
    const pulse = 0.67 + 0.33 * Math.sin(16 * age + p.angle);
    ctx.scale(r * pulse, r * pulse);
    ctx.rotate(p.angle + age * 1.7);
    ctx.fillStyle = '#ffcb3566';
    ctx.beginPath();
    ctx.arc(0, 0, 0.91, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -1.4);
    for (let k = 0; k < 4; k++) {
      ctx.quadraticCurveTo(0.13, -0.13, 1.4, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.lineWidth = 0.16;
    ctx.strokeStyle = '#ed9713';
    ctx.stroke();
    ctx.fillStyle = '#fffef3';
    ctx.fill();
  } else if (p.kind === 'pearl') {
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffffce';
    ctx.beginPath();
    ctx.arc(-r * .26, -r * .35, r * .34, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(p.angle + age * p.spin);
    const half = r * (0.32 + Math.abs(Math.cos(age * 5 + p.angle)));
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 1.22;
    ctx.strokeStyle = p.color;
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(half, 0);
    ctx.stroke();
    ctx.lineWidth = r * .29;
    ctx.strokeStyle = '#ffffffa8';
    ctx.beginPath();
    ctx.moveTo(-half, -r * .25);
    ctx.lineTo(half * .7, -r * .25);
    ctx.stroke();
  }
  ctx.restore();
}

function makeEmitter(canvas) {
  const ctx = canvas.getContext('2d');
  const board = canvas.parentElement;
  let active = [];
  let frame = null;
  let scale = 1;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    scale = board.clientWidth * dpr;
  }

  function paint(now) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(scale, scale);
    active = active.filter(p => {
      const age = (now - p.start) / 1000;
      if (age >= p.life) return false;
      if (age > 0) drawParticle(ctx, p, age);
      return true;
    });
    ctx.restore();
    frame = active.length ? requestAnimationFrame(paint) : null;
  }

  function burst(cells) {
    if (!ctx || !board.clientWidth) return;
    if (frame === null) resize();
    const now = performance.now();
    const buttons = board.querySelectorAll('.cookie-cell');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = reduced ? 3 : Math.min(46, Math.floor(330 / cells.length));
    for (const index of cells) {
      const cell = buttons[index];
      const x = (cell.offsetLeft + cell.offsetWidth / 2 - canvas.offsetLeft) / board.clientWidth;
      const y = (cell.offsetTop + cell.offsetHeight / 2 - canvas.offsetTop) / board.clientWidth;
      for (let k = 0; k < count; k++) {
        const kind = k % 4 === 0 ? 'glint' : k % 3 === 0 ? 'pearl' : 'sprinkle';
        const near = reduced || k % 5 === 0;
        active.push({
          kind, x: x + random(-.036, .036), y: y + random(-.03, .03),
          start: now + random(0, reduced ? 25 : 180),
          vx: random(-1, 1) * (near ? .23 : .53),
          vy: random(-.96, -.2) * (near ? .5 : 1),
          radius: kind === 'glint' ? random(.011, .026) : random(.005, .0105),
          angle: random(0, 6.28), spin: random(-15, 15),
          color: kind === 'pearl' && k % 2 ? '#f5ae14' : pick(candy),
          life: reduced ? .22 : random(1.13, 1.86)
        });
      }
    }
    if (active.length > 560) active = active.slice(-560);
    if (frame === null) frame = requestAnimationFrame(paint);
  }

  const observer = new ResizeObserver(() => { if (frame !== null) resize(); });
  observer.observe(board);
  return {
    burst,
    dispose() {
      observer.disconnect();
      if (frame !== null) cancelAnimationFrame(frame);
    }
  };
}

export default function SugarBurst({ event }) {
  const layer = useRef(null);
  const emitter = useRef(null);
  useEffect(() => {
    emitter.current = makeEmitter(layer.current);
    return () => emitter.current.dispose();
  }, []);
  useEffect(() => {
    if (event) emitter.current.burst([...event]);
  }, [event]);

  return <canvas className="sugar-burst" ref={layer} aria-hidden="true" />;
}
