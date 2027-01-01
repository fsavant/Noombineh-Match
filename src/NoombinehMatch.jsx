import React, { useEffect, useRef, useState } from 'react';
import { COOKIES, Cookie, BackgroundCookies } from './cookies/ChristmasCookies.jsx';
import { Controls, CandyButton, Icon, ModePicker } from './Controls.jsx';
import { useRankings, Rankings, ScoreForm } from './Ranking.jsx';
import { SIZE, MOVE_LIMIT, MODES, TIMINGS, advance, choose, randomCookie, shuffle, startRound } from './game.js';
import SugarBurst from './SugarBurst.jsx';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/chewy/latin-400.css';
import './game.css';

const MESSAGE_MS = 1000;
const musicURL = import.meta.env.VITE_OFFLINE_MUSIC || `${import.meta.env.BASE_URL}music.mp3`;
const rules = {
  classic: 'Make the most of 35 moves. Shuffle when you need to.',
  survive: 'Unlimited moves. The round ends when no swaps can make a match.'
};

function cheerFor(count) {
  if (count >= 5) return 'Soombinganzandoo!😎';
  if (count === 4) return 'Noombingadazoo!';
  return Math.random() < .5 ? 'Noombadeh!' : 'Soombadeh!';
}

function shower(count, id) {
  return Array.from({ length: count }, (_, n) => ({
    id: id + '-' + n, type: randomCookie(), left: Math.random() * 100,
    size: 15 + Math.random() * 21, duration: 2 + Math.random() * 1.6,
    delay: Math.random() * .4, rotate: Math.random() * 360, drift: (Math.random() - .5) * 90
  }));
}

function Soundtrack({ playing }) {
  const ref = useRef(null);
  useEffect(() => {
    const audio = ref.current;
    audio.volume = .3;
    if (!playing) { audio.pause(); return; }
    const play = () => { if (audio.paused) audio.play().catch(() => {}); };
    play();
    // Browsers may wait for a gesture before starting the soundtrack.
    const events = ['pointerdown', 'touchend', 'keydown'];
    events.forEach(event => window.addEventListener(event, play, { once: true }));
    return () => events.forEach(event => window.removeEventListener(event, play));
  }, [playing]);
  return <audio loop ref={ref} src={musicURL} hidden />;
}

function Tray({ game, onSelect, notice }) {
  const { board, phase, selected, matched, pair, drops } = game;
  const popping = phase === 'pop' ? matched : null;
  return (
    <div className="board-space">
      <div className="cookie-board" data-phase={phase} style={{ '--size': SIZE }}>
        <SugarBurst event={popping} />
        {board.map((cookie, i) => {
          const row = Math.floor(i / SIZE);
          const col = i % SIZE;
          const sign = pair?.a === i ? 1 : pair?.b === i ? -1 : 0;
          const picked = selected === i;
          const falling = phase === 'shuffle' || drops?.[i];
          const action = sign ? phase : popping?.has(i) ? 'pop'
            : falling ? 'drop' : picked ? 'picked' : 'float';
          const motion = {
            '--tilt': (i % 2 ? 11 : -11) + 'deg',
            '--float-duration': (2.5 + (i % 7) * .28) + 's',
            '--float-delay': -(i % 11) * .24 + 's'
          };
          if (sign) {
            motion['--dx'] = pair.dx * sign * 108 + '%';
            motion['--dy'] = pair.dy * sign * 108 + '%';
          }
          if (falling) {
            motion['--drop-y'] = (-108 * (drops?.[i] || 1)) + '%';
            motion['--drop-time'] = (320 + 32 * (drops?.[i] || 1) + col * 9) + 'ms';
          }
          return (
            <button type="button" className="cookie-cell" key={i} data-cookie={cookie}
              aria-pressed={picked} disabled={phase !== 'ready'}
              aria-label={`${COOKIES[cookie].name}, row ${row + 1}, column ${col + 1}`}
              onClick={() => onSelect(i)} style={motion}>
              <span className={`cookie-motion cookie-${action}`}>
                <Cookie type={cookie} />
              </span>
            </button>
          );
        })}
        {notice && (
          <div className={`message ${notice.kind}`} role="status" key={notice.id}
            style={{ '--duration': MESSAGE_MS + 'ms', '--text-size': (notice.text.length > 16 ? 7.6 : notice.text.length > 12 ? 9.2 : 12.5) + 'cqmin' }}>
            <span>{notice.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function Modal({ children, close }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} className="game-dialog">
      <button className="close-dialog" aria-label="Dismiss" onClick={close}><Icon name="close"/></button>
      {children}
    </dialog>
  );
}

export default function NoombinehMatch() {
  const [game, setGame] = useState(() => startRound());
  const [music, setMusic] = useState(true);
  const [notice, setNotice] = useState(null);
  const [confetti, setConfetti] = useState([]);
  const [dialog, setDialog] = useState(null);
  const [roundID, setRoundID] = useState(0);
  const sequence = useRef(0);
  const { phase, mode, turns, score } = game;
  const survive = mode === 'survive';
  const ended = phase === 'over';
  const busy = TIMINGS[phase] !== undefined;
  const { scores, persisted, save } = useRankings(mode);

  // The next step is scheduled only for this exact position. Resetting the
  // round cancels the old step, including any unfinished chain.
  useEffect(() => {
    if (!TIMINGS[phase]) return;
    const timer = setTimeout(() => setGame(advance(game)), TIMINGS[phase]);
    return () => clearTimeout(timer);
  }, [game, phase]);

  useEffect(() => {
    const id = ++sequence.current;
    if (phase === 'pop') {
      setNotice({ id, text: cheerFor(game.matched.size), kind: 'success' });
      setConfetti(shower(Math.min(22, game.matched.size * 4), id));
    } else if (phase === 'miss') {
      setNotice({ id, text: 'Dambaneh?!🤔', kind: 'miss' });
    } else if (phase === 'shuffle') {
      setNotice({ id, text: 'Shuffle!', kind: 'shuffle' });
    } else if (phase === 'over') {
      setConfetti(shower(40, id));
      setDialog('over');
    }
  }, [phase, game.matched]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!confetti.length) return;
    const timer = setTimeout(() => setConfetti([]), 4100);
    return () => clearTimeout(timer);
  }, [confetti]);

  const reset = (nextMode = mode) => {
    setGame(startRound(nextMode));
    setNotice(null);
    setConfetti([]);
    setDialog(null);
    setRoundID(v => v + 1);
  };

  function selectMode(next) {
    if (mode === next) return;
    if (turns && !ended) setDialog(next);
    else reset(next);
  }
  const close = () => setDialog(null);
  return (
    <div className="game-shell" data-mode={mode}>
      <div className="decor" aria-hidden="true">
        <BackgroundCookies confetti={confetti} />
        {[15, 35, 55, 75, 90, 25, 65, 45].map((x, i) =>
          <span key={x} className="honey-drop" style={{ left: x+'%', animationDelay: i*.61+'s' }} />)}
      </div>
      <main className="game-panel">
        <header className="game-header">
          <h1><Cookie type="gingerbread" className="title-cookie" /><span>Noombineh!</span></h1>
          <ModePicker mode={mode} onChange={selectMode} />
          <div className="stats">
            <div className="stat"><Cookie type="star"/><p>Score</p><p>{score.toLocaleString('en-US')}</p></div>
            <div className="stat">
              <Icon name="moves"/><p>Moves</p>
              <p className={survive ? 'endless' : MOVE_LIMIT - turns <= 10 ? 'low' : ''}>
                {survive ? '∞' : MOVE_LIMIT - turns}
              </p>
            </div>
          </div>
        </header>
        <Tray key={roundID} game={game} notice={notice} onSelect={i => setGame(choose(game, i))}/>
        <Controls survive={survive} busy={busy} ended={ended}
          onRestart={() => reset()} onShuffle={() => setGame(shuffle(game))}
          onMusic={() => setMusic(v => !v)} music={music}
          onSave={() => setDialog('save')} onRank={() => setDialog('ranking')}/>
        {survive && <small className="survive-rule">
          {ended ? 'No moves left!' : "Play until you’re stuck"}
          {' · '}{turns} {turns === 1 ? 'move' : 'moves'} played
        </small>}
      </main>
      {dialog && (
        <Modal key={dialog} close={close}>
          {dialog === 'over' && (
            <>
              <Cookie type="star" className="prize" />
              <h2>{survive ? 'No moves left!' : 'Game Over!'}</h2>
              <p>{MODES[mode]} · {turns} {turns === 1 ? 'move' : 'moves'} played</p>
              <strong className="final-score">{score.toLocaleString('en-US')}</strong>
              <div className="dialog-buttons">
                <CandyButton tone="mint" onClick={() => reset()}>Play Again</CandyButton>
                <CandyButton tone="honey" onClick={() => setDialog('save')}>Save Score</CandyButton>
              </div>
            </>
          )}
          {MODES[dialog] && (
            <>
              <h2>Start {MODES[dialog]}?</h2>
              <p>{rules[dialog]}</p>
              <p>This will reset your current score.</p>
              <div className="dialog-buttons">
                <CandyButton tone="berry" onClick={close}>Keep Playing</CandyButton>
                <CandyButton tone="mint" onClick={() => reset(dialog)}>Start</CandyButton>
              </div>
            </>
          )}
          {dialog === 'save' && <ScoreForm score={score} close={close} onSave={(name, value) => {
            save(name, value);
            setConfetti(shower(36, ++sequence.current));
            setDialog('ranking');
          }} />}
          {dialog === 'ranking' && <Rankings {...{ mode, scores, persisted, close }} />}
        </Modal>
      )}
      <Soundtrack playing={music} />
    </div>
  );
}
