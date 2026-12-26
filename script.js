const ingredients = [
  { id: "rice", name: "ライス", icon: "🍚" },
  { id: "chicken", name: "チキン", icon: "🍗" },
  { id: "beef", name: "ビーフ", icon: "🥩" },
  { id: "potato", name: "じゃがいも", icon: "🥔" },
  { id: "carrot", name: "ニンジン", icon: "🥕" },
];

const recipes = [
  { name: "チキンカレー", required: ["rice", "chicken", "potato"], visual: "🍛" },
  { name: "ビーフカレー", required: ["rice", "beef", "carrot"], visual: "🍛" },
  { name: "野菜カレー", required: ["rice", "potato", "carrot"], visual: "🥕" },
  { name: "ポークカレー", required: ["rice", "beef", "potato"], visual: "🍛" },
];

let score = 0;
let combo = 0;
let timeLeft = 60;
let selected = [];
let currentOrder = null;
let timer = null;
let gameActive = false;
let soundEnabled = true;

const scoreElement = document.querySelector("#score");
const comboElement = document.querySelector("#combo");
const timeElement = document.querySelector("#time");
const orderText = document.querySelector("#orderText");
const orderIngredients = document.querySelector("#orderIngredients");
const ingredientsElement = document.querySelector("#ingredients");
const selectedElement = document.querySelector("#selectedIngredients");
const serveButton = document.querySelector("#serveButton");
const clearButton = document.querySelector("#clearButton");
const feedbackElement = document.querySelector("#feedback");
const plate = document.querySelector("#plate");
const plateText = document.querySelector("#plateText");
const startScreen = document.querySelector("#startScreen");
const endScreen = document.querySelector("#endScreen");
const startButton = document.querySelector("#startButton");
const restartButton = document.querySelector("#restartButton");
const soundButton = document.querySelector("#soundButton");

function createIngredientButtons() {
  ingredientsElement.innerHTML = "";
  for (const ingredient of ingredients) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ingredient";
    button.dataset.id = ingredient.id;
    button.innerHTML = `
      <span class="ingredient-icon">${ingredient.icon}</span>
      <span class="ingredient-name">${ingredient.name}</span>
    `;
    button.addEventListener("click", () => toggleIngredient(ingredient));
    ingredientsElement.appendChild(button);
  }
}

function toggleIngredient(ingredient) {
  if (!gameActive) return;

  const index = selected.indexOf(ingredient.id);
  if (index >= 0) {
    selected.splice(index, 1);
  } else if (selected.length < 3) {
    selected.push(ingredient.id);
  } else {
    showFeedback("具材は3つまで！", false);
    return;
  }

  updateSelection();
  playTone(220, 0.04);
}

function updateSelection() {
  document.querySelectorAll(".ingredient").forEach((button) => {
    button.classList.toggle("selected", selected.includes(button.dataset.id));
  });

  if (selected.length === 0) {
    selectedElement.innerHTML = "<p>具材をえらんでね</p>";
  } else {
    selectedElement.innerHTML = selected
      .map((id) => {
        const item = ingredients.find((candidate) => candidate.id === id);
        return `<div class="selection-chip"><span>${item.icon} ${item.name}</span><span>×</span></div>`;
      })
      .join("");
  }

  serveButton.disabled = selected.length !== 3;
  plate.classList.toggle("active", selected.length > 0);
  plateText.textContent = selected.length ? "調理中" : "皿";
}

function newOrder() {
  currentOrder = recipes[Math.floor(Math.random() * recipes.length)];
  orderText.textContent = currentOrder.name;
  orderIngredients.innerHTML = currentOrder.required
    .map((id) => {
      const item = ingredients.find((candidate) => candidate.id === id);
      return `<span class="order-chip">${item.icon}${item.name}</span>`;
    })
    .join("");
}

function clearSelection() {
  selected = [];
  updateSelection();
  plateText.textContent = "皿";
}

function normalize(list) {
  return [...list].sort().join(",");
}

function serve() {
  if (!gameActive || selected.length !== 3) return;

  const correct = normalize(selected) === normalize(currentOrder.required);

  if (correct) {
    combo += 1;
    const earned = 100 + (combo - 1) * 25;
    score += earned;
    showFeedback(`おいしそう！ +${earned}点`, true);
    playTone(480, 0.12);
  } else {
    combo = 0;
    score = Math.max(0, score - 30);
    showFeedback("具材が違う！ -30点", false);
    playTone(130, 0.16);
  }

  scoreElement.textContent = score;
  comboElement.textContent = `x${combo === 0 ? 1 : combo}`;
  clearSelection();
  newOrder();
}

let feedbackTimer = null;
function showFeedback(message, good) {
  feedbackElement.textContent = message;
  feedbackElement.className = `feedback show ${good ? "good" : "bad"}`;
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    feedbackElement.className = "feedback";
  }, 1100);
}

function playTone(frequency, duration) {
  if (!soundEnabled) return;

  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration);
  } catch {
    // The game remains playable when Web Audio is unavailable.
  }
}

function startGame() {
  score = 0;
  combo = 0;
  timeLeft = 60;
  selected = [];
  gameActive = true;

  scoreElement.textContent = "0";
  comboElement.textContent = "x1";
  timeElement.textContent = "60";
  startScreen.classList.add("hidden");
  endScreen.classList.add("hidden");
  clearSelection();
  newOrder();

  clearInterval(timer);
  timer = setInterval(() => {
    timeLeft -= 1;
    timeElement.textContent = timeLeft;
    if (timeLeft <= 10) {
      timeElement.style.color = "#b94a3d";
    } else {
      timeElement.style.color = "";
    }

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

function endGame() {
  gameActive = false;
  clearInterval(timer);
  clearSelection();

  let rank = "見習いシェフ";
  if (score >= 1200) rank = "カレー名人";
  else if (score >= 700) rank = "カレー職人";
  else if (score >= 300) rank = "カレー助手";

  document.querySelector("#resultTitle").textContent = `${rank}！`;
  document.querySelector("#resultText").textContent =
    `スコアは ${score} 点です。最高コンボは ${Math.max(combo, 1)} でした！`;
  endScreen.classList.remove("hidden");
  playTone(600, 0.25);
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
serveButton.addEventListener("click", serve);
clearButton.addEventListener("click", clearSelection);
soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundButton.textContent = soundEnabled ? "♪" : "×";
  soundButton.setAttribute("aria-label", soundEnabled ? "効果音を切る" : "効果音をオンにする");
});

createIngredientButtons();
