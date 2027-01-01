import React from 'react';
import { MODES } from './game.js';

const symbols = {
  restart: <path d="M5 10a8.6 8.6 0 1 1 1.5 7.5M4 4.5v6h6" />,
  shuffle: <path d="M3 6h2.5c5.8 0 7 12 13 12H21m-3.5-3.5L21 18l-3.5 3.5M3 18h2.5c1.9 0 3.2-1.6 4.6-3.8M14 9.5c1.4-2.2 2.5-3.5 4.5-3.5H21m-3.5-3.5L21 6l-3.5 3.5" />,
  locked: <><rect x="4" y="10" width="16" height="11" rx="3"/><path d="M7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 14v3"/></>,
  save: <><path d="M4 3h12l5 5v11q0 2-2 2H5q-2 0-2-2V5q0-2 1-2ZM8 3v6h7V3M7 21v-7h10v7"/></>,
  music: <><path d="M9 17V6l12-3v11M9 10l12-3"/><g fill="currentColor"><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="15" rx="3" ry="2.5"/></g></>,
  mute: <path d="M3 9h4l5-4v14l-5-4H3ZM17 10l5 5m0-5-5 5" />,
  trophy: <><path d="M6 3h12v5c0 5-2.6 8-6 8s-6-3-6-8ZM6 6H2q0 7 6 7m10-7h4q0 7-6 7M12 16v5m-5 0h10"/><path d="M12 7v4M10 9h4" strokeWidth="1.7"/></>,
  infinity: <path d="M12 12C9 7 7.5 6.5 6 6.5a5.5 5.5 0 0 0 0 11c5.3 0 6.7-11 12-11a5.5 5.5 0 0 1 0 11c-2.2 0-3.6-1.7-6-5.5Z"/>,
  grid: <g fill="currentColor" stroke="none">{[3,13].flatMap(x => [3,13].map(y => <rect key={x+'-'+y} x={x} y={y} width="8" height="8" rx="2.2"/>))}</g>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  moves: <path d="M3 8h17l-5-5M21 16H4l5 5"/>
};

export function Icon({ name }) {
  return (
    <svg aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2.65" strokeLinecap="round" strokeLinejoin="round">
      {symbols[name]}
    </svg>
  );
}

export function ModePicker({ mode, onChange }) {
  return (
    <div className="mode-picker" role="group" aria-label="Game mode">
      {Object.entries(MODES).map(([id, name]) => (
        <button type="button" key={id} onClick={() => onChange(id)} aria-pressed={mode === id}>
          <Icon name={id === 'classic' ? 'grid' : 'infinity'} />{name}
        </button>
      ))}
    </div>
  );
}

export function CandyButton({ tone, icon, children, ...props }) {
  return (
    <button type="button" className={`candy-button ${tone}`} {...props}>
      {icon && <Icon name={icon} />}<span>{children}</span>
    </button>
  );
}

export function Controls({ survive, busy, ended, onRestart, onShuffle, onSave, onMusic, music, onRank }) {
  return (
    <footer className="game-footer">
      <CandyButton tone="cherry" icon="restart" onClick={onRestart}>New Game</CandyButton>
      <CandyButton tone="mint" icon={survive ? 'locked' : 'shuffle'}
        disabled={survive || ended || busy} onClick={onShuffle}>
        {survive ? 'No Shuffle' : 'Shuffle'}
      </CandyButton>
      <CandyButton tone="honey" icon="save" onClick={onSave} disabled={busy}>Save Score</CandyButton>
      <CandyButton tone="blue" icon={music ? 'music' : 'mute'} onClick={onMusic} aria-pressed={music}>
        {music ? 'Music' : 'Muted'}
      </CandyButton>
      <CandyButton tone="berry" icon="trophy" onClick={onRank}>Ranking</CandyButton>
    </footer>
  );
}
