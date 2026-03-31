import sqlite3 from "sqlite3";
import { open } from "sqlite";

export async function initDb() {
  const db = await open({
    filename: "./db/db.sqlite",
    driver: sqlite3.Database
  });

  // Créer la table challenges si elle n'existe pas
  await db.exec(`
    CREATE TABLE IF NOT EXISTS challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      left_label TEXT NOT NULL,
      right_label TEXT NOT NULL,
      left_img_url TEXT NOT NULL,
      right_img_url TEXT NOT NULL
    )
  `);

  // Créer la table votes si elle n'existe pas
  await db.exec(`
    CREATE TABLE IF NOT EXISTS votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challenge_id INTEGER NOT NULL,
      ip_address TEXT NOT NULL,
      choice TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (challenge_id) REFERENCES challenges(id)
    )
  `);

  return db;
}