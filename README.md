# AI Security Trainer

**[Launch the interactive trainer →](https://ochoaj92-lgtm.github.io/isc2-AI-Cert-Trainer/)**

Study for the ISC2 AI Security pilot through hands-on enterprise and critical-infrastructure AI security scenarios. This independent study companion runs in a browser without an account.

[![The trainer dashboard showing the current quest, personal progress and six study domains](docs/dashboard.png)](https://ochoaj92-lgtm.github.io/isc2-AI-Cert-Trainer/)

## Play through the course

1. **Start a quest.** Pick any of the six domains. Watch the interactive animated briefing (synced narration, live slide tables and diagrams, AISC topic guides with conceptual SVG figures, book deep dive, exam checklist and pause-and-predict check), make the scenario decision, then answer the slide check. Correct both challenges to finish. Retry with feedback as often as needed.
2. **Practice recall.** Review 439 flashcards, match terms to definitions or try a five-minute sprint. A missed flashcard returns the next day. Subsequent correct recalls move the interval to three days and then seven.
3. **Check your progress.** Accuracy uses first attempts. Immediate corrections preserve the initial miss. Mark guesses even when you get the answer right. Progress shows weak sections and their study links.
4. **Test yourself.** Try an optional ten-question domain boss or take any of the four three-hour, 160-question practice exams. Timers continue if you leave. The trainer scores unanswered items as misses and reveals explanations—including per-distractor rationales and standard citations—after submission.
5. **Unlock the final boss.** Complete all 41 quests. The final has 60 distinct questions with checkpoints after 20 and 40. The mastery badge requires 51 correct answers. This achievement does not predict an official exam result.

### How the final adapts

The trainer draws four core questions per domain from the chapter summaries. For the other 36 questions, it ranks the last ten first attempts in each subsection. Incorrect answers count fully, correct guesses count half and repeated misses raise the priority. The trainer favors unseen questions when priorities tie. When too few questions match missed topics, it fills the remaining places using domain weights and related domains. The two original practice exams have a separate question bank.

### Points, rewards and privacy

Earn 10 points per quest challenge, 25 for completing a quest and 100 for finishing a domain. Clearing optional bosses, completing practice exams and beating the final also earn points. Each award pays once. Create your own reward in **Rewards** and redeem it when you have enough points. Lifetime XP and badges stay with you.

Your browser saves one local profile in IndexedDB. The trainer sends no answers or progress to a server. Use **Settings → Export backup** before clearing browser data or moving devices. **Restore backup** checks a JSON backup and asks before replacing the current profile. Private browsing and storage restrictions can prevent permanent saves.

## Source material and credits

All lessons and challenges use only the two supplied PDFs. The library links use physical PDF page numbers.

- [Unofficial Study Guide: ISC2 AI Security Certification Pilot Exam](ISC2_AI_Cert_Unofficial_Book.pdf) by Vijayamurugan P & Claude, first edition, November 2026.
- [Speed reading slides](ISC2_AI_Cert_Unofficial_Book_Slides.pdf), the companion slide deck.

The guide is released under [Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The adapted educational content is shared under the same license. Adaptations include condensed lessons, interactive decisions, reorganized questions and newly written scenario challenges. Both original PDFs are provided unchanged. The book’s repeated copy of Chapter 8 is counted only once.

This is an unofficial, independent study aid. ISC2 is a trademark of ISC2, Inc. The project is unaffiliated with ISC2 and contains practice material only.

## Run and maintain the app

Use Node.js 24, npm and a recent browser. The app uses React, TypeScript, Vite and Tailwind CSS. Fonts, icons, course data and PDFs are served locally.

```sh
npm ci
npm run dev
```

Open the project URL printed by Vite. The default address is <http://localhost:5173/isc2-AI-Cert-Trainer/>.

```sh
npm test
npx playwright install chromium
npm run test:e2e
npm run build
npm run preview
```

The six authored quest files are in `src/data/d1.json` through `d6.json`. Each section has a scenario decision, a core boss item and four applied items. Preserve question IDs, option order and correct-answer indices when editing a published course because saved attempts reference them.

Run `python3 scripts/extract.py` with Poppler’s `pdftotext` installed to rebuild flashcards, slide checks and practice exam data from the PDF edition. Run `python3 scripts/extract_material.py` to rebuild the structured slide visuals, exam checklists and book deep dives (`src/data/briefings/m1.json`–`m6.json`), `python3 scripts/extract_aisc_db.py` (when `ISC2_AISC_2026.db` is present locally) to rebuild the AISC 2026 topic guides (`a1.json`–`a6.json`), curated 4-option question banks (`aisc_boss.json`, `aisc_exams.json`) and glossary flashcards (`aisc_cards.json`), and `python3 scripts/narrate.py` to render the local narration MP3s and `src/films/timing.json`. The build uses the checked-in data.

The Pages workflow tests pull requests and deploys successful builds from `main`. For a fork, enable GitHub Actions in **Settings → Pages**, then update Vite’s base path, the Playwright URL and the launch links for the new repository.
