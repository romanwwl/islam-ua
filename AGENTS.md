# Kalimo: instructions for AI agents

This file is for every AI agent working in this repository (Claude, ChatGPT/Codex, others). Read it before changing anything.

## What this repository is

Kalimo is a mobile app for learning the Arabic language: alphabet, numbers, grammar, vocabulary. It is being built from the code of ISLAM UA 2.0, an Expo / React Native app (TypeScript) that also had prayer times and other religious content. Everything religious is being removed here and moved to a separate app, Iqra Deen (`romanwwl/iqra-deen`).

The owner is Roman. He is not a programmer: he describes what he wants, AI agents build it. Explain results in plain words, with click-by-click steps when he has to do something himself.

**Read `docs/projects-map.md` first.** It is the project map (in Russian): decisions, what is taken from where, what is removed, open questions, who is doing what right now. If this file and the map disagree, the map wins.

## Branches

| Branch | What it is | Rule |
| --- | --- | --- |
| `rn` | Base branch for Kalimo (Expo app) | Changes arrive through pull requests |
| `kalimo` | Kalimo work branch, created from `rn` | Where the first batch is built |
| `rn-release` | Pushing here starts a Codemagic build that goes to TestFlight | Never push without Roman's explicit word |
| `main`, `release` | Old ISLAM UA 1.x (Vite + Svelte + Capacitor) | Archive. Do not touch. `README.md` still describes this old version |

## Working together (Claude and ChatGPT)

1. One builder per task, the other reviews. Check the "who does what" line at the end of the project map before starting.
2. Work on your own branch: `claude/<task>` or `codex/<task>`. Hand work over as a pull request. Do not push directly to `rn`.
3. Do not edit files another agent is changing in an open pull request.
4. Roman makes the decisions: name, design, sections, what to remove. If something is undecided, do not decide it yourself. Tell Roman and ask for it to be added to "Открытые вопросы" in the map.
5. Do not edit `docs/projects-map.md` directly. It is a copy; the master lives in Roman's Claude project and is updated from there.

## Product rules Roman has set

- Interface languages: English and Russian. Arabic taught is Modern Standard Arabic.
- Learning is tests, quizzes and games, not a lesson path.
- Design: wherever a symbol or icon can replace text, use it. Leave out text that carries no real information.
- Letter audio is pre-recorded mp3 files, not speech synthesis.
- Words must never break mid-word in answer options.
- Corrections are collected into a list and released as one batch to TestFlight. Only Roman submits to the App Store.
- Arabic content (grammar rules, vocabulary, transcription) has not been proofread by a person who knows Arabic. Flag anything doubtful; do not silently "fix" Arabic you are unsure about.

## Technical notes

- Expo SDK 58, React Native 0.88, TypeScript. Expo changes its APIs every release: check the versioned docs at `https://docs.expo.dev/versions/v58.0.0/` before using an Expo API from memory.
- Add packages with `npx expo install <package>`, not `npm install`.
- Screens live in `app/` (Expo Router), shared UI in `components/`, logic in `lib/`, content in `data/*.json`, themes in `theme/`.
- `ios/` and `android/` folders are generated in the cloud build. Never create or edit them by hand; native settings go in `app.json` and `plugins/`.
- The iOS build runs on Codemagic (`codemagic.yaml`). It depends on `tools/patch-podfile.js` and `plugins/withoutPush.js`; do not remove them.
- The bundle ID stays `ua.islamua.app`: the app keeps its existing App Store record.

## Before you call a task done

- Run `npm run typecheck` and fix every error.
- Say what you actually checked. If you could not run the app on a phone or simulator, say so.
- List what changed in plain words, and anything Roman has to do himself.
