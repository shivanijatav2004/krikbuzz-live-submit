// Usage: node load.js https://your-app.onrender.com
const url = (process.argv[2] || 'http://localhost:3000').replace(/^http/, 'ws') + '/ws?matchId=demo';
const seen = new Map(), clients = 50;
for (let i = 0; i < clients; i++) new WebSocket(url).onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.type === 'ball') seen.set(m.seq, [...(seen.get(m.seq) || []), Date.now()]);
};
setTimeout(() => {
  const rows = [...seen.values()].slice(1, -1);
  const full = rows.filter(t => t.length === clients).length;
  console.log(`balls ${rows.length}, reached all ${clients}: ${full}, worst spread ${Math.max(0, ...rows.map(t => Math.max(...t) - Math.min(...t)))} ms`);
  process.exit(rows.length && full === rows.length ? 0 : 1);
}, 20000);
