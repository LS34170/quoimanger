import express from "express";
import { initDb } from "./db.js";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Pour parser JSON et form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ⚡ Servir le dossier "public"
app.use(express.static(path.join(__dirname, "public")));

const db = await initDb();

async function startServer() {
  app.get("/", (req, res) => {
    res.send("Hello from Quoi Manger!");
  });

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

app.use(express.json());

app.get("/api/challenges/current", async (req, res) => {
  try {
    const ip =
      req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress;

    // Chercher un challenge non voté par l'IP
    const challenge = await db.get(
      `
      SELECT * FROM challenges
      WHERE id NOT IN (
        SELECT challenge_id FROM votes WHERE ip_address = ?
      )
      ORDER BY RANDOM()
      LIMIT 1
    `,
      [ip],
    );

    // Si tous ont été votés, prendre n'importe lequel
    if (!challenge) {
      challenge = await db.get(`
        SELECT * FROM challenges
        ORDER BY RANDOM()
        LIMIT 1
      `);
    }

    if (!challenge) {
      return res.status(404).json({ error: "Aucun challenge trouvé" });
    }

    res.json(challenge);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

app.post("/api/vote", async (req, res) => {
  try {
    const { challengeId, choice } = req.body;

    // 🔒 Validation simple
    if (!challengeId || !choice) {
      return res.status(400).json({ error: "challengeId et choice requis" });
    }

    if (!["left", "right"].includes(choice)) {
      return res
        .status(400)
        .json({ error: "choice doit être 'left' ou 'right'" });
    }
    // 📍 Vérifier que le challenge existe
    const challenge = await db.get("SELECT id FROM challenges WHERE id = ?", [
      challengeId,
    ]);
    if (!challenge) {
      return res.status(404).json({ error: "Challenge introuvable" });
    }

    // 📍 Récupérer l'IP
    const ip =
      req.headers["x-forwarded-for"]?.split(",")[0] || req.socket.remoteAddress;

    // Vérifier si l'IP a déjà voté pour ce challenge
    const existingVote = await db.get(
      "SELECT * FROM votes WHERE challenge_id = ? AND ip_address = ?",
      [challengeId, ip],
    );

    if (existingVote) {
      // Déjà voté → renvoyer le vote existant
      return res.json({
        success: true,
        message: "Vous avez déjà voté pour ce challenge",
        vote: existingVote,
      });
    }

    // 💾 Insertion en base
    const result = await db.run(
      `INSERT INTO votes (challenge_id, ip_address, choice)
       VALUES (?, ?, ?)`,
      [challengeId, ip, choice],
    );

    res.json({
      success: true,
      voteId: result.lastID,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

app.get("/api/results/:challengeId", async (req, res) => {
  try {
    const { challengeId } = req.params;

    // Vérifier que le challenge existe
    const challenge = await db.get("SELECT id FROM challenges WHERE id = ?", [
      challengeId,
    ]);
    if (!challenge) {
      return res.status(404).json({ error: "Challenge introuvable" });
    }

    // Compter les votes
    const leftVotesRow = await db.get(
      "SELECT COUNT(*) as count FROM votes WHERE challenge_id = ? AND choice = 'left'",
      [challengeId],
    );
    const rightVotesRow = await db.get(
      "SELECT COUNT(*) as count FROM votes WHERE challenge_id = ? AND choice = 'right'",
      [challengeId],
    );

    res.json({
      challengeId,
      leftVotes: leftVotesRow.count,
      rightVotes: rightVotesRow.count,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});
