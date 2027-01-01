import React, { useEffect, useState } from 'react';
import { Cookie } from './cookies/ChristmasCookies.jsx';
import { CandyButton } from './Controls.jsx';
import { MODES } from './game.js';

const keyFor = mode => mode === 'classic' ? 'noombineh_rankings' : 'noombineh_survive_rankings';

async function readScores(mode) {
  const key = keyFor(mode);
  try {
    const saved = window.storage?.get
      ? (await window.storage.get(key, true))?.value
      : localStorage.getItem(key);
    const parsed = JSON.parse(saved || '[]');
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function useRankings(mode) {
  const [scores, setScores] = useState([]);
  const [persisted, setPersisted] = useState(true);
  useEffect(() => {
    let current = true;
    setScores([]);
    setPersisted(true);
    readScores(mode).then(saved => { if (current) setScores(saved); });
    return () => { current = false; };
  }, [mode]);

  async function save(name, score) {
    const entry = { name, score, date: new Date().toLocaleDateString() };
    const next = [...scores, entry].sort((a, b) => b.score - a.score).slice(0, 10);
    setScores(next);
    try {
      const key = keyFor(mode);
      if (window.storage?.set) await window.storage.set(key, JSON.stringify(next), true);
      else localStorage.setItem(key, JSON.stringify(next));
      setPersisted(true);
    } catch {
      setPersisted(false);
    }
  }
  return { scores, persisted, save };
}

export function Rankings({ mode, scores, persisted, close }) {
  return (
    <>
      <h2>{MODES[mode]} Ranking</h2>
      {!persisted && <p>Scores are available for this session only.</p>}
      {scores.length === 0 ? (
        <p>No records yet!<br/>Be the first champion! <Cookie type="star" className="ranking-cookie"/></p>
      ) : (
        <ol className="leaderboard">
          {scores.map(({ name, date, score }, i) => (
            <li key={i}>
              <span>{i + 1}</span>
              <div><bdi>{name}</bdi><small>{date}</small></div>
              <strong>{score.toLocaleString('en-US')}</strong>
            </li>
          ))}
        </ol>
      )}
      <CandyButton tone="honey" onClick={close}>Close</CandyButton>
    </>
  );
}

export function ScoreForm({ score, onSave, close }) {
  const [name, setName] = useState('');
  return (
    <form onSubmit={e => { e.preventDefault(); if (name.trim()) onSave(name.trim(), score); }}>
      <h2>Save Score</h2>
      <strong className="final-score">{score.toLocaleString('en-US')}</strong>
      <input aria-label="Your name" dir="auto" placeholder="Your name..." value={name}
        autoFocus maxLength={15} onChange={e => setName(e.target.value)} />
      <div className="dialog-buttons">
        <CandyButton tone="berry" onClick={close}>Cancel</CandyButton>
        <CandyButton type="submit" tone="mint" disabled={!name.trim()}>Save</CandyButton>
      </div>
    </form>
  );
}
