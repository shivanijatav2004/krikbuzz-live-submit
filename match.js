import { q, one, run } from './db.js';
import { llm } from './llm.js';
import { summarise } from './summary.js';
export let latestSummary = null;
export const BUCKETS = ['0-5', '6-10', '11+'];
const TEAMS = [
  { name: 'India', bat: ['Aarav','Rohan','Vivaan','Kabir','Ishaan','Arjun','Dev','Neel','Yash','Om','Parth'], bowl: ['Flynn','Cooper','Mason','Riley','Blake'] },
  { name: 'Australia', bat: ['Jack','Liam','Noah','Ethan','Lucas','Henry','Owen','Finn','Hugo','Max','Leo'], bowl: ['Sameer','Tanmay','Harsh','Nikhil','Varun'] }];

export const inningsBalls = (game, innings) => q('SELECT * FROM balls WHERE game=? AND innings=? ORDER BY seq', game, innings);
export function score(balls) {
  const runs = balls.reduce((s, b) => s + b.runs, 0), wickets = balls.reduce((s, b) => s + b.wicket, 0);
  const legal = balls.filter(b => !b.extra).length;
  return { runs, wickets, legal, overs: `${Math.floor(legal / 6)}.${legal % 6}`, runRate: legal ? +(runs * 6 / legal).toFixed(2) : 0 };
}
const done = s => s.legal >= 120 || s.wickets >= 10;

export function state() {
  const last = one('SELECT * FROM balls ORDER BY seq DESC LIMIT 1');
  const game = last?.game ?? 1, innings = last?.innings ?? 1;
  const s = score(last ? inningsBalls(game, innings) : []);
  // The only open over is the first one that has not started.
  let open = { game, innings, over: (last?.over ?? 0) + 1 };
  if (last && (done(s) || last.over === 20)) open = innings === 1 ? { game, innings: 2, over: 1 } : { game: game + 1, innings: 1, over: 1 };
  return { id: 'demo', game, innings, batting: TEAMS[innings - 1].name, score: s, open, lastSeq: last?.seq ?? 0 };
}

export function nextBall(broadcast) {
  const last = one('SELECT * FROM balls ORDER BY seq DESC LIMIT 1');
  let game = last?.game ?? 1, innings = last?.innings ?? 1;
  let balls = last ? inningsBalls(game, innings) : [];
  if (done(score(balls))) { if (innings === 1) innings = 2; else { innings = 1; game++; } balls = []; }
  const s = score(balls), over = Math.floor(s.legal / 6) + 1, team = TEAMS[innings - 1];
  const r = Math.random();
  let runs = 0, extra = null, wicket = 0;
  if (r < 0.04) { extra = r < 0.02 ? 'wide' : 'noball'; runs = 1; }
  else if (r < 0.09) wicket = 1;
  else runs = [0,0,0,1,1,1,1,2,2,3,4,4,6][Math.floor(Math.random() * 13)];
  // Next batter replaces whoever got out; strike rotates on odd runs and at over end.
  let pair = [0, 1], next = 2, strike = 0, legal = 0;
  for (const b of balls) {
    if (b.wicket) pair[strike] = next++;
    else if (!b.extra && b.runs % 2) strike ^= 1;
    if (!b.extra && ++legal % 6 === 0) strike ^= 1;
  }
  const ball = { game, innings, over, ball: (s.legal % 6) + 1, batter: team.bat[pair[strike]], bowler: team.bowl[(over - 1) % 5], runs, extra, wicket };
  const what = wicket ? 'OUT!' : extra ? `${extra}, 1 run` : runs === 4 ? 'FOUR!' : runs === 6 ? 'SIX!' : `${runs} run(s)`;
  ball.commentary = `${ball.bowler} to ${ball.batter}: ${what}`;
  const { lastInsertRowid } = run('INSERT INTO balls(game,innings,over,ball,batter,bowler,runs,extra,wicket,commentary) VALUES(?,?,?,?,?,?,?,?,?,?)', ...Object.values(ball));
  const seq = Number(lastInsertRowid);
  const all = [...balls, ball], now = score(all);
  if (!extra && now.legal % 6 === 0 || done(now)) settle(game, innings, over, all);
  broadcast({ type: 'ball', seq, ...ball, state: state() });
  if (done(now)) summarise(game, innings, team.name).then(x => { latestSummary = x; broadcast({ type: 'summary', ...x }); }).catch(console.error);
  // Fire and forget: AI commentary arrives later and never delays the ball.
  llm('Write one short cricket commentary line using ONLY the given data. No scores, statistics or numbers that are not given.', JSON.stringify(ball)).then(text => {
    const allowed = JSON.stringify(ball).match(/\d+/g) || [];
    if (!text || (text.match(/\d+/g) || []).some(n => !allowed.includes(n))) return;
    run('UPDATE balls SET commentary=? WHERE seq=?', text, seq);
    broadcast({ type: 'commentary', seq, text });
  }).catch(() => {});
  return seq;
}

function settle(game, innings, over, balls) {
  const total = balls.filter(b => b.over === over).reduce((s, b) => s + b.runs, 0);
  const right = total <= 5 ? 0 : total <= 10 ? 1 : 2;
  for (const p of q('SELECT user, bucket FROM preds WHERE game=? AND innings=? AND over=?', game, innings, over)) {
    const gap = Math.abs(BUCKETS.indexOf(p.bucket) - right);
    run('UPDATE preds SET points=? WHERE game=? AND innings=? AND over=? AND user=?', gap === 0 ? 10 : gap === 1 ? 3 : 0, game, innings, over, p.user);
  }
}
