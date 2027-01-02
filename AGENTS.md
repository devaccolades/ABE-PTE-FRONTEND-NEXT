# AGENTS.md

Notes for anyone, human or AI, changing this repo. Setup and environment
variables are in [README.md](README.md).

This is the Next.js frontend for the ABE PTE mock tests. It runs full timed
exams and single-question practice. Marking happens in the backend.

## Backend

- Repo: https://github.com/devaccolades/ABE-PTE-BACKEND
- Usual local folder, from this one: `../../backend/ABE-PTE-BACKEND`
- Stack: Django 5.2, Django REST Framework, Celery and Redis

| Looking for | Where in the backend repo |
| --- | --- |
| API routes (all under `/mocktest/`) | `mocktest/urls.py`, `mocktest/views.py` |
| Fields each question sends | `mocktest/serializers.py` |
| Section timers, moving on, finishing | `mocktest/services/session_finalization.py` |
| Marking | `examinor/` |
| Written rules | `SESSION_FINALIZATION_CONTRACT.md`, `EVALUATION_SCORING_CONTRACT.md` |

**This app calls the production backend by default.** Set
`NEXT_PUBLIC_MOCKTEST_BASE_URL` in `.env.local` before testing. A test exam on
production creates real sessions and paid transcription and marking work.

The backend accepts browser requests from `http://localhost:3000`, so run the
frontend on that port when testing locally.

## Commands

```bash
npm install
npm run dev
npm run build
npm run lint
npm test
```

Every pull request runs lint, `npm test` and the build
(`.github/workflows/tests.yml`). `npm test` runs every `*.test.mjs` file; there
are none yet.

Older lint errors are listed in `eslint-suppressions.json`, so lint reports only
new ones. After fixing an old one, run `npx eslint --prune-suppressions`. Do not
add new problems to that file.

Backend tests run from the backend repo with `python manage.py test`.

## Where things are

| Path | What it does |
| --- | --- |
| `src/components/ExamShell.jsx` | Runs the exam: loads, submits, moves on, restores after a refresh |
| `src/components/questions/` | One component per question type |
| `src/components/hooks/useSectionTimer.js` | Section countdown |
| `src/components/hooks/useAudioRecorder.js` | Microphone recording |
| `src/components/NameGate.jsx` | Name, paper choice and starting a session |
| `src/components/questions/PreExam.jsx` | Checks before the exam starts |
| `src/app/mock-test/` | Single-question practice |
| `src/store.js` | Shared state and the backend URL |

To add a question type, add a component and a `case` in
`renderQuestionComponent` in both `ExamShell.jsx` and
`src/app/mock-test/mockComponent/ExamComponent.jsx`.

## Rules that are easy to break

- **Section timeouts.** A request with the `timer-exceeded: true` header closes
  the section the student is in. Sending it again after that closes the next
  section. `sectionJump` asks the backend where the student is before every
  report. Do not replace this with a plain retry.
- **A failed request is not the end of the exam.** Only complete the session
  when the backend replies that no question is left. Otherwise offer a retry.
- **`phase === "finished"` submits the answer immediately.** To make Next
  available without submitting, use `"writing"`.
- **Practice and the exam share state.** `isMockTest`, `isTimeExpired` and the
  `section_time_left` key are used by both. Each route sets the flags it needs
  when it opens. If you change one side, check the other.
- **Clear answers between questions.** `resetAnswer()` stops an answer or
  recording carrying over. It also empties `question_name`, and nothing can be
  submitted until the next question has loaded.
- **Typed blanks are sent by position**, joined with `|`. Keep empty blanks in
  place (`|second|third`), because the backend marks by position.
- **Essay and Summarize Written Text have their own timers** and never report a
  section timeout. The backend lists them in `PER_QUESTION_TIMER_SUBSECTIONS`.
- **Listening section time is the section total minus 600 seconds**, because
  Summarize Spoken Text runs on its own 10-minute timer.
- **Recordings are not always WebM.** Name uploads with `recordingFileName()`,
  because transcription relies on the file extension.
- **Refreshing must not lose the exam.** Do not rename the `localStorage` keys
  used in `ExamShell.jsx` without updating the code that restores them.

## Before merging a change to the exam

Against a local backend, check that:

1. a full exam runs through all four sections and completes;
2. a section timer running out opens the next section, with nothing else closed;
3. refreshing keeps the question and the time left, before and during the exam;
4. an exam started after practice, in the same tab, has the right section time;
5. a failed request shows a retry and does not end the exam.

## Git

Work on a branch and open a pull request into `main`. Both repos are public on
GitHub: never commit secrets, student data, recordings or question papers.
