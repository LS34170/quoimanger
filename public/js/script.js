// Sélecteurs
const leftImg = document.getElementById("left-img");
const rightImg = document.getElementById("right-img");
const leftPercent = document.getElementById("left-percent");
const rightPercent = document.getElementById("right-percent");
const button = document.getElementById("new-challenge-btn");

let currentChallengeId = null;

button.addEventListener("click", loadChallenge);

// Charger un challenge
async function loadChallenge() {
  try {
    const res = await fetch("/api/challenges/current");
    const challenge = await res.json();

    currentChallengeId = challenge.id;

    leftImg.src = challenge.left_img_url;
    leftImg.alt = challenge.left_label;
    rightImg.src = challenge.right_img_url;
    rightImg.alt = challenge.right_label;

    leftPercent.textContent = "";
    rightPercent.textContent = "";

    leftImg.onclick = () => vote("left");
    rightImg.onclick = () => vote("right");
  } catch (err) {
    console.error("Erreur en chargeant le challenge:", err);
  }
}

// Envoyer un vote
async function vote(choice) {
  try {
    const res = await fetch("/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId: currentChallengeId, choice }),
    });
    const data = await res.json();
    console.log("Vote enregistré:", data);

    // Mettre à jour les pourcentages
    await updateResults();
  } catch (err) {
    console.error("Erreur en votant:", err);
  }
}

// Récupérer les résultats et calculer les pourcentages
async function updateResults() {
  try {
    const res = await fetch(`/api/results/${currentChallengeId}`);
    const results = await res.json();

    const total = results.leftVotes + results.rightVotes;
    if (total === 0) return;

    const leftPct = Math.round((results.leftVotes / total) * 100);
    const rightPct = Math.round((results.rightVotes / total) * 100);

    leftPercent.textContent = `${leftPct}%`;
    rightPercent.textContent = `${rightPct}%`;
  } catch (err) {
    console.error("Erreur en récupérant les résultats:", err);
  }
}

// Charger le premier challenge
loadChallenge();
