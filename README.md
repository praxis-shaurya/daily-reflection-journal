# Stillpoint

A privacy-first guided journaling demo: one daily question, gentle local follow-ups, a searchable history, and a transparent look back at recurring topics.

## Run locally

Open `index.html` in a modern browser. No build step or dependencies are required.

## Current MVP

- One rotating daily reflection question
- Follow-up prompts selected in the browser from words in the current draft
- Write and update today's reflection
- Browse and search previous reflections
- A seven-day topic recap using a small, visible set of word matches
- A fictional sample week that stays in memory and is never saved
- Optional browser speech dictation with a disclosure before the microphone starts
- Export saved reflections as a JSON file
- Delete saved reflections from this browser
- Responsive layout for desktop and mobile

Reflections are stored in this browser's local storage and are not sent to a Stillpoint server. They are not encrypted; avoid using a shared device if that is a concern. Clearing browser site data also deletes saved reflections. Browser speech recognition may send audio to the browser provider for transcription; it starts only after the user opts in and confirms.

## Next steps

- Validate the prompt experience and habit retention with early users
- Add import and encrypted sync only after validating demand and the privacy model
