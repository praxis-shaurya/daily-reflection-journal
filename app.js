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

const followUps = [
  { pattern: /\b(work|job|project|deadline|meeting|career|team)\b/i, question: "What part of this feels within your control, even a little?" },
  { pattern: /\b(rest|sleep|tired|break|slow|overwhelmed|pace)\b/i, question: "What might a small, realistic moment of rest look like for you?" },
  { pattern: /\b(friend|family|partner|people|conversation|relationship|together)\b/i, question: "What would you like the other person to understand about this?" },
  { pattern: /\b(change|learn|new|practice|progress|different|try|trying)\b/i, question: "What is one small next step that feels possible?" },
  { pattern: /\b(joy|happy|music|create|art|garden|laugh|walk)\b/i, question: "How could you make a little more room for that?" },
  { pattern: /\b(mistake|hard|difficult|stuck|worry|worried|afraid)\b/i, question: "What would you say to someone you care about in the same situation?" }
];

const topicRules = [
  { name: "Rest & balance", pattern: /\b(rest|sleep|tired|break|slow|overwhelmed|pace)\b/i },
  { name: "Work & purpose", pattern: /\b(work|project|meeting|job|career|team|deadline)\b/i },
  { name: "People & connection", pattern: /\b(friend|family|partner|people|conversation|relationship|together)\b/i },
  { name: "Change & growth", pattern: /\b(change|learn|new|practice|progress|different|try|trying)\b/i },
  { name: "Joy & creativity", pattern: /\b(joy|happy|music|create|art|garden|laugh|walk)\b/i }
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
const followUpCard = document.querySelector("#follow-up-card");
const followUpQuestion = document.querySelector("#follow-up-question");
const addFollowUpButton = document.querySelector("#add-follow-up");
const voiceArea = document.querySelector(".voice-area");
const voiceButton = document.querySelector("#voice-button");
const voiceConsent = document.querySelector("#voice-consent");
const voiceStartButton = document.querySelector("#voice-start");
const voiceCancelButton = document.querySelector("#voice-cancel");
const exportButton = document.querySelector("#export-data");
const sampleButton = document.querySelector("#sample-button");
const exitDemoButton = document.querySelector("#exit-demo");
const demoBanner = document.querySelector("#demo-banner");
const historyKicker = document.querySelector("#history-kicker");
const historyHeading = document.querySelector("#history-heading");
const weekSummary = document.querySelector("#week-summary");
const themeList = document.querySelector("#theme-list");
const weekDisclosure = document.querySelector("#week-disclosure");

const today = dateKey(new Date());
let entries = loadEntries();
let demoEntries = [];
let demoMode = false;
let activeDate = today;
const dailyPrompt = prompts[dayOfYear(new Date()) % prompts.length];
let currentPrompt = dailyPrompt;
let recognition = null;

todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
}).format(new Date()).toUpperCase();

questionElement.textContent = currentPrompt;
exportButton.disabled = entries.length === 0;
loadEntry(today);
renderHistory();

saveButton.addEventListener("click", saveEntry);
searchInput.addEventListener("input", renderHistory);
clearDataButton.addEventListener("click", clearData);
backToTodayButton.addEventListener("click", () => loadEntry(today));
answerElement.addEventListener("input", updateFollowUp);
addFollowUpButton.addEventListener("click", addFollowUp);
voiceButton.addEventListener("click", openVoiceConsent);
voiceStartButton.addEventListener("click", startVoiceDictation);
voiceCancelButton.addEventListener("click", () => cancelVoiceDictation());
exportButton.addEventListener("click", exportEntries);
sampleButton.addEventListener("click", enterDemoMode);
exitDemoButton.addEventListener("click", exitDemoMode);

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
  const entry = visibleEntries().find((item) => item.date === date);
  const isToday = date === today;
  currentPrompt = entry?.prompt || (isToday && !demoMode ? dailyPrompt : "");
  questionElement.textContent = currentPrompt || "A reflection from your journal";
  answerElement.value = entry?.answer || "";
  answerElement.disabled = !isToday || demoMode;
  saveButton.hidden = !isToday || demoMode;
  backToTodayButton.hidden = isToday || demoMode;
  voiceArea.hidden = !isToday || demoMode;
  demoBanner.hidden = !demoMode;
  sampleButton.hidden = demoMode;
  historyKicker.textContent = demoMode ? "FICTIONAL EXAMPLE" : "YOUR SPACE";
  historyHeading.textContent = demoMode ? "Sample reflections" : "Past reflections";
  saveHint.textContent = demoMode
    ? "Sample entries are not saved."
    : isToday
      ? "Saved in this browser only."
      : "Past reflections are read-only.";
  saveLabel.textContent = entry ? "Update reflection" : "Save reflection";
  statusMessage.textContent = "";
  cancelVoiceDictation(false);
  updateFollowUp();
  renderHistory();
  renderThemes();
}

function saveEntry() {
  if (demoMode) return;
  const answer = answerElement.value.trim();
  if (!answer) {
    statusMessage.textContent = "Write a little something before saving.";
    answerElement.focus();
    return;
  }

  const previousEntries = [...entries];
  const existingIndex = entries.findIndex((entry) => entry.date === today);
  const entry = { date: today, prompt: currentPrompt, answer, updatedAt: new Date().toISOString() };

  if (existingIndex === -1) entries.push(entry);
  else entries[existingIndex] = entry;

  if (!persistEntries()) {
    entries = previousEntries;
    return;
  }

  statusMessage.textContent = "Saved for you. Take a breath.";
  saveLabel.textContent = "Update reflection";
  renderHistory();
  renderThemes();
  exportButton.disabled = entries.length === 0;
}

function renderHistory() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const currentEntries = visibleEntries();
  const matchingEntries = [...currentEntries]
    .sort((a, b) => b.date.localeCompare(a.date))
    .filter((entry) => `${entry.prompt} ${entry.answer}`.toLocaleLowerCase().includes(query));

  entryCount.textContent = String(currentEntries.length);
  entryList.replaceChildren();
  emptyHistory.hidden = matchingEntries.length > 0;
  if (currentEntries.length > 0 && matchingEntries.length === 0) {
    emptyHistory.textContent = "No reflections match that search.";
    emptyHistory.hidden = false;
  } else {
    emptyHistory.textContent = currentEntries.length
      ? ""
      : demoMode
        ? "No sample reflections to show."
        : "Your reflections will find a home here.";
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
  if (demoMode) {
    statusMessage.textContent = "Exit the sample week before clearing your saved reflections.";
    return;
  }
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
  exportButton.disabled = true;
}

function visibleEntries() {
  return demoMode ? demoEntries : entries;
}

function updateFollowUp() {
  const answer = answerElement.value.trim();
  if (demoMode || activeDate !== today || answer.length < 28) {
    followUpCard.hidden = true;
    return;
  }

  const followUp = followUps.find((item) => item.pattern.test(answer))?.question
    || "If you could carry one thought from this reflection into tomorrow, what would it be?";
  followUpQuestion.textContent = followUp;
  followUpCard.dataset.question = followUp;
  followUpCard.hidden = false;
}

function addFollowUp() {
  const question = followUpCard.dataset.question;
  if (!question || answerElement.disabled) return;
  answerElement.value = `${answerElement.value.trimEnd()}\n\nA thought to explore: ${question}\n`;
  updateFollowUp();
  answerElement.focus();
  answerElement.setSelectionRange(answerElement.value.length, answerElement.value.length);
}

function renderThemes() {
  const currentEntries = visibleEntries();
  const todayDate = new Date(`${today}T00:00:00`);
  const oldestDate = new Date(todayDate);
  oldestDate.setDate(oldestDate.getDate() - 6);
  const oldestDay = dateKey(oldestDate);
  const recentEntries = currentEntries.filter((entry) => {
    return entry.date >= oldestDay && entry.date <= today;
  });

  themeList.replaceChildren();
  if (!recentEntries.length) {
    weekSummary.textContent = "As you write, recurring topics can show up here.";
    weekDisclosure.textContent = demoMode
      ? "Example week only. Simple word matches, not advice or a diagnosis."
      : "Simple word matches, calculated in this browser—not advice or a diagnosis.";
    return;
  }

  weekSummary.textContent = `${recentEntries.length} reflection${recentEntries.length === 1 ? "" : "s"} in the last 7 days.`;
  weekDisclosure.textContent = demoMode
    ? "Example week only. Simple word matches, not advice or a diagnosis."
    : "Simple word matches, calculated in this browser—not advice or a diagnosis.";

  const matches = topicRules
    .map((topic) => ({
      name: topic.name,
      count: recentEntries.filter((entry) => topic.pattern.test(entry.answer)).length
    }))
    .filter((topic) => topic.count > 0)
    .sort((a, b) => b.count - a.count);

  if (!matches.length) {
    weekSummary.textContent += " No recurring topics matched the small set of cues used here.";
    return;
  }

  for (const topic of matches.slice(0, 3)) {
    const chip = document.createElement("span");
    chip.className = "theme-chip";
    chip.textContent = `${topic.name} · ${topic.count}`;
    themeList.append(chip);
  }
}

function enterDemoMode() {
  const dayOffset = (amount) => {
    const date = new Date();
    date.setDate(date.getDate() - amount);
    return dateKey(date);
  };

  demoEntries = [
    {
      date: dayOffset(4),
      prompt: "What has been taking up the most space in your mind today?",
      answer: "Work felt like a lot this week, but a quiet walk after dinner gave me room to rest. I want to protect a little time to slow down.",
      updatedAt: new Date().toISOString()
    },
    {
      date: dayOffset(2),
      prompt: "Who made a difference to your day, and how?",
      answer: "A friend checked in and it reminded me how much small moments of connection matter. I want to make more room for the people I care about.",
      updatedAt: new Date().toISOString()
    },
    {
      date: today,
      prompt: "What is one thing you handled better than you might have in the past?",
      answer: "A project at work went better than I expected. I felt proud—and a bit surprised at myself. Maybe change can feel good when I take it one step at a time.",
      updatedAt: new Date().toISOString()
    }
  ];
  demoMode = true;
  searchInput.value = "";
  loadEntry(today);
}

function exitDemoMode() {
  demoMode = false;
  demoEntries = [];
  searchInput.value = "";
  loadEntry(today);
}

function openVoiceConsent() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    statusMessage.textContent = "Voice dictation is not supported here. You can use your device keyboard's dictation instead.";
    return;
  }
  voiceButton.hidden = true;
  voiceConsent.hidden = false;
  voiceStartButton.focus();
}

function closeVoiceConsent() {
  voiceConsent.hidden = true;
  voiceButton.hidden = false;
  voiceStartButton.disabled = false;
}

function cancelVoiceDictation(showStatus = true) {
  const activeRecognition = recognition;
  recognition = null;
  if (activeRecognition) {
    activeRecognition.onresult = null;
    activeRecognition.onerror = null;
    activeRecognition.onend = null;
    try {
      activeRecognition.abort();
    } catch (error) {
      console.error("Could not stop browser dictation.", error);
    }
    if (showStatus) statusMessage.textContent = "Dictation stopped. You can continue typing.";
  }
  closeVoiceConsent();
}

function startVoiceDictation() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    closeVoiceConsent();
    statusMessage.textContent = "Voice dictation is not supported in this browser.";
    return;
  }

  try {
    recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    voiceStartButton.disabled = true;
    statusMessage.textContent = "Listening…";
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript)
        .join(" ")
        .trim();
      if (transcript) {
        answerElement.value = `${answerElement.value.trimEnd()}${answerElement.value.trim() ? "\n" : ""}${transcript}`;
        answerElement.dispatchEvent(new Event("input"));
        statusMessage.textContent = "Dictation added. Review it before saving.";
      }
    };
    recognition.onerror = (event) => {
      statusMessage.textContent = event.error === "not-allowed"
        ? "Microphone access was not allowed. You can still type your reflection."
        : "Voice input stopped. You can continue typing.";
    };
    recognition.onend = () => {
      recognition = null;
      closeVoiceConsent();
    };
    recognition.start();
  } catch (error) {
    console.error("Could not start browser dictation.", error);
    recognition = null;
    closeVoiceConsent();
    statusMessage.textContent = "Voice input could not start. You can continue typing.";
  }
}

function exportEntries() {
  if (!entries.length) return;
  const exportData = {
    format: "stillpoint-reflections",
    version: 1,
    exportedAt: new Date().toISOString(),
    entries
  };
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `stillpoint-reflections-${today}.json`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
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
