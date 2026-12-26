import { DatabaseSync } from 'node:sqlite';
export const db = new DatabaseSync(process.env.DB_FILE || 'krik.db');
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE, name TEXT, hash TEXT, role TEXT);
CREATE TABLE IF NOT EXISTS balls(seq INTEGER PRIMARY KEY AUTOINCREMENT, game INT, innings INT, over INT, ball INT,
  batter TEXT, bowler TEXT, runs INT, extra TEXT, wicket INT, commentary TEXT);
CREATE TABLE IF NOT EXISTS preds(game INT, innings INT, over INT, user INT, bucket TEXT, points INT,
  PRIMARY KEY(game, innings, over, user));
CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY, user INT, name TEXT, text TEXT, at INT);`);
export const q = (sql, ...a) => db.prepare(sql).all(...a);
export const one = (sql, ...a) => db.prepare(sql).get(...a);
export const run = (sql, ...a) => db.prepare(sql).run(...a);
