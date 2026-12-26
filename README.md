# Krikbuzz Live

Real-time match centre: Node, Express, ws, SQLite, Groq.

## Run (step by step)
1. Node.js 22.13 ya naya install karein (`node -v` se check karein).
2. ZIP extract karein, us folder mein terminal kholein.
3. `npm install`
4. `.env.example` ki copy banakar naam `.env` rakhein. JWT_SECRET, ADMIN_PASSWORD badlein; GROQ_API_KEY daalein (optional).
5. `npm start`, phir http://localhost:3000 kholein.
6. `npm test` se tests chalayein.

## Live link (Render)
1. Code GitHub par push karein (`.env` push na ho).
2. Render > New > Web Service > repo chunein.
3. Build: `npm install`, Start: `npm start`.
4. Environment mein `.env` wale variables aur `NODE_VERSION=22.16.0` daalein (PORT nahi).
5. `/api/health` check karein.

Note: free hosting par SQLite file restart/redeploy par mit sakti hai. Permanent data ke liye persistent disk ya Postgres chahiye. Free service idle hone par so bhi sakti hai.

## Walkthrough answers
- Missed balls: har ball ka badhta `seq` DB mein hai. Client `since=<last seq>` bhejta hai; server replay synchronously bhejta hai, isliye beech mein nayi ball nahi ghusti.
- AI stats invent nahi karta: LLM sirf intent chunta hai, numbers aur jawab code DB se banata hai. Commentary mein anjaan number ho to reject.
- 100,000 fans: sabse pehle ek Node process ka fan-out (CPU, memory, connections) tootega. Uske baad SQLite writes aur `state()` calls. Hal: kai WebSocket instances + Redis pub/sub, cached state, Postgres.

## Extras
Innings summary (G2), offline scorecard PWA, voice "Ask" (browser support zaroori).
Load test: `node load.js <url>`.

## Not built
G1 (Redis), push notifications.
Limits: chat rate limit memory mein hai (single instance).

## Test logins
- Admin: `admin@krik.test` / `change-me-123` (demo only; set the same values on the host)
- Fan: create one with the Sign up button

## Feature status
| Feature | Status |
|---|---|
| Live score over WebSocket with replay | Done |
| Over prediction and leaderboard | Done |
| Chat with moderation and rate limit | Done |
| Ask (answers from match data) | Done |
| Innings summary (G2), offline scorecard, voice Ask | Done |
| Redis scaling (G1), push notifications | Not built |

## AI usage log
| Date | Tool | Used for | What I checked or changed myself |
|---|---|---|---|
| Dec 2026 | Claude | Generated the project code, tests, README and ARCHITECTURE.md | TODO: write your own work here |
