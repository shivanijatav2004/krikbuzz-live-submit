import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
const base = 'http://localhost:3999';
const srv = spawn('node', ['server.js'], { env: { ...process.env, PORT: '3999', DB_FILE: ':memory:', BALL_MS: '100', GROQ_API_KEY: '' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(r => srv.stdout.once('data', r));
after(() => srv.kill());
const post = (url, body, token) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });

test('health, auth, roles, moderation, rate limit, ask', async () => {
  assert.deepEqual(await (await fetch(base + '/api/health')).json(), { status: 'ok' });
  const { token } = await (await post('/api/auth/signup', { email: 'a@b.co', password: 'secret1', name: 'A' })).json();
  assert.equal((await post('/api/matches/demo/simulate', {}, token)).status, 403);
  assert.equal((await post('/api/matches/demo/chat', { text: 'you idiot' }, token)).status, 422);
  for (let i = 0; i < 4; i++) assert.equal((await post('/api/matches/demo/chat', { text: 'go India' }, token)).status, 201);
  assert.equal((await post('/api/matches/demo/chat', { text: 'again' }, token)).status, 429);
  const a = await (await post('/api/matches/demo/ask', { question: 'who will win?' }, token)).json();
  assert.match(a.answer, /can’t answer/);
  const open = (await (await fetch(base + '/api/matches/demo')).json()).open;
  const pick = { innings: open.innings, over: open.over, bucket: '6-10' };
  assert.equal((await post('/api/matches/demo/predictions', { ...pick, over: open.over - 1 }, token)).status, 409);
});
test('reconnect replays missed balls in order', async () => {
  await new Promise(r => setTimeout(r, 600));
  const ws = new WebSocket('ws://localhost:3999/ws?matchId=demo&since=2');
  const seqs = [];
  await new Promise(r => ws.onmessage = e => { const m = JSON.parse(e.data); if (m.type === 'ball' && seqs.push(m.seq) === 6) r(); });
  ws.close();
  assert.deepEqual(seqs, [3, 4, 5, 6, 7, 8]);
});
