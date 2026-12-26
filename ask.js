// The LLM only picks an intent. Every number is computed here from the database.
import { llm } from './llm.js';
import { state, inningsBalls } from './match.js';
const RULES = { top_scorer: /top ?scor|most runs|sabse (zyada|jyada) run/i, top_bowler: /top ?bowler|most wickets|sabse (zyada|jyada) wicket/i,
  boundaries: /fours?|sixe?s?|boundar|chauk|chhakk/i, run_rate: /run ?rate/i, score: /score|kitne run|total|overs?\b|how many wickets/i };
export async function ask(question) {
  let intent = Object.keys(RULES).find(k => RULES[k].test(question));
  // Questions about things this data cannot answer are refused.
  if (/predict|will|who.*win|jeet|last (match|year)|career|average|toss|weather/i.test(question)) intent = null;
  else if (!intent) intent = await llm(`Reply with exactly one of: ${Object.keys(RULES).join(', ')}, unknown. Pick unknown unless that stat for the current innings fully answers the question.`, question);
  const s = state(), balls = inningsBalls(s.game, s.innings);
  const best = (key, val) => {
    const t = {}; for (const b of balls) t[b[key]] = (t[b[key]] || 0) + val(b);
    return Object.entries(t).sort((a, b) => b[1] - a[1])[0];
  };
  const low = question.toLowerCase();
  const other = s.batting === 'India' ? 'australia' : 'india';
  if (low.includes(other)) return `I can only answer about the current innings, where ${s.batting} are batting.`;
  const player = [...new Set(balls.flatMap(b => [b.batter, b.bowler]))].find(n => new RegExp(`\\b${n}\\b`, 'i').test(question));
  if (player && intent !== null) {
    const faced = balls.filter(b => b.batter === player), bowled = balls.filter(b => b.bowler === player);
    if (faced.length && /run|score|scored/i.test(question)) return `${player} has ${faced.reduce((t, b) => t + (b.extra ? 0 : b.runs), 0)} runs this innings.`;
    if (bowled.length && /wicket/i.test(question)) return `${player} has ${bowled.reduce((t, b) => t + b.wicket, 0)} wickets this innings.`;
    return 'I can tell you a batter’s runs or a bowler’s wickets for this innings.';
  }
  if (balls.length && intent) {
    if (intent === 'top_scorer') { const [n, v] = best('batter', b => b.extra === 'wide' || b.extra === 'noball' ? 0 : b.runs); return `${n} is the top scorer this innings with ${v} runs.`; }
    if (intent === 'top_bowler') { const [n, v] = best('bowler', b => b.wicket); return v ? `${n} has the most wickets this innings: ${v}.` : 'No wickets yet this innings.'; }
    if (intent === 'boundaries') return `This innings: ${balls.filter(b => b.runs === 4).length} fours and ${balls.filter(b => b.runs === 6).length} sixes.`;
    if (intent === 'run_rate') return `Current run rate is ${s.score.runRate}.`;
    if (intent === 'score') return `${s.batting} are ${s.score.runs}/${s.score.wickets} after ${s.score.overs} overs.`;
  }
  return 'I can’t answer that from this match’s data. Try score, run rate, top scorer, top bowler or boundaries.';
}
