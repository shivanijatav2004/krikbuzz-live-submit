# Architecture

## Diagram
```mermaid
flowchart LR
  B[Browser / PWA] -- REST --> S[Express server]
  S -- WebSocket /ws --> B
  T[Ball timer or admin simulate] --> M[match.js]
  S --> M
  M --> D[(SQLite)]
  S --> D
  S -. moderation, ask intent, summary .-> L[Groq LLM]
```

## Data model
| Table | Columns | Notes |
|---|---|---|
| users | id, email (unique), name, hash, role | password hashed with scrypt; role is fan or admin |
| balls | seq, game, innings, over, ball, batter, bowler, runs, extra, wicket, commentary | seq only increases; used for replay |
| preds | game, innings, over, user, bucket, points | primary key allows one prediction per user per over |
| chat | id, user, name, text, at | last 50 returned |

## Reconnect
The client sends `/ws?matchId=demo&since=<seq>`. The server replays newer balls synchronously, so no new ball can slip in between.

## Trade-offs
- SQLite: simple setup, but data can be lost on restart on free hosting.
- One Node process: chat rate limit is in memory and WebSocket fan-out does not scale horizontally.
- LLM is optional: every call has a 4 s timeout and a fallback. Numbers in "Ask" come from the database.
- Match data is simulated.
