"use strict";

const STORAGE_KEY = "stillpoint-reflections-v1";

const prompts = [
  "What is something small that brought you a little joy recently?",
  "What has been taking up the most space in your mind today?",
  "When did you feel most like yourself this week?",
  "What would you like to give yourself permission to let go of?",
  "What is one thing you handled better than you might have in the past?",
  "What do you need more of in your life right now?",
  "Who made a difference to your day, and how?",
  "What is something you are looking forward to, however small?",
  "What would a kinder version of your inner voice say today?",
  "What is one thing you wish you had more time to notice?"
];

const questionElement = document.querySelector("#question");
const answerElement = document.querySelector("#answer");
const todayLabel = document.querySelector("#today-label");
const saveButton = document.querySelector("#save-button");
const saveLabel = document.querySelector("#save-label");
const saveHint = document.querySelector("#save-hint");
const statusMessage = document.querySelector("#status-message");
const entryList = document.querySelector("#entry-list");
const entryCount = document.querySelector("#entry-count");
const emptyHistory = document.querySelector("#empty-history");
const searchInput = document.querySelector("#search");
const clearDataButton = document.querySelector("#clear-data");
const backToTodayButton = document.querySelector("#back-to-today");

const today = dateKey(new Date());
let entries = loadEntries();
let activeDate = today;
const dailyPrompt = prompts[dayOfYear(new Date()) % prompts.length];
let currentPrompt = dailyPrompt;

todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
}).format(new Date()).toUpperCase();

questionElement.textContent = currentPrompt;
loadEntry(today);
renderHistory();

saveButton.addEventListener("click", saveEntry);
searchInput.addEventListener("input", renderHistory);
clearDataButton.addEventListener("click", clearData);
backToTodayButton.addEventListener("click", () => loadEntry(today));

function loadEntries() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    if (!Array.isArray(stored)) return [];
    return stored.filter((entry) =>
      entry &&
      typeof entry.date === "string" &&
      typeof entry.prompt === "string" &&
      typeof entry.answer === "string"
    );
  } catch (error) {
    console.error("Could not read saved reflections.", error);
    return [];
  }
}

function persistEntries() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch (error) {
    console.error("Could not save reflections in this browser.", error);
    statusMessage.textContent = "Could not save. Check your browser storage settings and try again.";
    return false;
  }
}

function loadEntry(date) {
  activeDate = date;
  const entry = entries.find((item) => item.date === date);
  const isToday = date === today;
  currentPrompt = entry?.prompt || (isToday ? dailyPrompt : "");
  questionElement.textContent = currentPrompt || "A reflection from your journal";
  answerElement.value = entry?.answer || "";
  answerElement.disabled = !isToday;
  saveButton.hidden = !isToday;
  backToTodayButton.hidden = isToday;
  saveHint.textContent = isToday ? "Only you can see this." : "Past reflections are read-only.";
  saveLabel.textContent = entry ? "Update reflection" : "Save reflection";
  statusMessage.textContent = "";
  renderHistory();
}

function saveEntry() {
  const answer = answerElement.value.trim();
  if (!answer) {
    statusMessage.textContent = "Write a little something before saving.";
    answerElement.focus();
    return;
  }

  const existingIndex = entries.findIndex((entry) => entry.date === today);
  const entry = { date: today, prompt: currentPrompt, answer, updatedAt: new Date().toISOString() };

  if (existingIndex === -1) entries.push(entry);
  else entries[existingIndex] = entry;

  if (!persistEntries()) return;

  statusMessage.textContent = "Saved for you. Take a breath.";
  saveLabel.textContent = "Update reflection";
  renderHistory();
}

function renderHistory() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const matchingEntries = [...entries]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((entry) => `${entry.prompt} ${entry.answer}`.toLocaleLowerCase().includes(query));

  entryCount.textContent = String(entries.length);
  entryList.replaceChildren();
  emptyHistory.hidden = matchingEntries.length > 0;
  if (entries.length > 0 && matchingEntries.length === 0) {
    emptyHistory.textContent = "No reflections match that search.";
    emptyHistory.hidden = false;
  } else {
    emptyHistory.textContent = entries.length ? "" : "Your reflections will find a home here.";
  }

  for (const entry of matchingEntries) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "entry-button";
    button.setAttribute("aria-current", entry.date === activeDate ? "true" : "false");
    button.addEventListener("click", () => loadEntry(entry.date));

    const date = document.createElement("span");
    date.className = "entry-date";
    date.textContent = formatDate(entry.date);

    const preview = document.createElement("span");
    preview.className = "entry-preview";
    preview.textContent = entry.answer.replace(/\s+/g, " ");

    button.append(date, preview);
    entryList.append(button);
  }
}

function clearData() {
  if (!entries.length) {
    statusMessage.textContent = "There are no saved reflections to clear.";
    return;
  }
  if (!window.confirm("Permanently delete all reflections saved in this browser?")) return;

  const previousEntries = entries;
  entries = [];
  if (!persistEntries()) {
    entries = previousEntries;
    return;
  }

  searchInput.value = "";
  loadEntry(today);
  statusMessage.textContent = "Your saved reflections have been cleared.";
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dayOfYear(date) {
  const start = Date.UTC(date.getFullYear(), 0, 0);
  const current = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.floor((current - start) / 86400000);
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(year, month - 1, day)).toUpperCase();
}
