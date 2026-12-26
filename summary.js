// G2: facts come from the DB; the LLM may only reword them.
import { llm } from './llm.js';
import { score, inningsBalls } from './match.js';
const top = (balls, key, val) => Object.entries(balls.reduce((t, b) => (t[b[key]] = (t[b[key]] || 0) + val(b), t), {})).sort((a, b) => b[1] - a[1])[0];
export async function summarise(game, innings, team) {
  const balls = inningsBalls(game, innings), s = score(balls);
  const [bat, runs] = top(balls, 'batter', b => b.extra ? 0 : b.runs), [bowl, wk] = top(balls, 'bowler', b => b.wicket), [over, most] = top(balls, 'over', b => b.runs);
  const highlights = [`${bat} top scored with ${runs} runs`, `${bowl} took the most wickets: ${wk}`, `Over ${over} was the biggest, with ${most} runs`];
  const plain = `${team} finished on ${s.runs}/${s.wickets} in ${s.overs} overs.`;
  const facts = [plain, ...highlights].join(' ');
  const text = await llm('Write a two sentence cricket innings summary using only these facts. Add no other numbers.', facts);
  const ok = text && (text.match(/\d+/g) || []).every(n => (facts.match(/\d+/g) || []).includes(n));
  return { game, innings, summary: ok ? text : plain, highlights };
}
