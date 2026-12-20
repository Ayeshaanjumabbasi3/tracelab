# TraceLab

Practise breadth-first search and find the first step where your answer goes off course. TraceLab keeps your correct steps so you can fix the mistake without restarting.

## Try the example

Choose **Shared neighbour**, start at **A** and submit `A B D C E F`. At step 3, the queue is `C D E`. D is adjacent to B, but C has waited longer. Choose **C** to continue, then **D**, **E** and **F**.

- Pick one of six graphs and any starting node. Type the whole answer or use the node buttons.
- Hide the queue for independent practice. Request a hint or inspect each queue in the step history.
- Switch between English and Roman Urdu without losing progress.

The app runs in the browser. Refreshing resets the session. No login, analytics, AI service or API key is required.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

## Verify a change

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The build includes TypeScript checks. Playwright serves the production build. On Linux, install browser dependencies using `npx playwright install --with-deps chromium` if needed.

## Design

- [Worked examples and rules](docs/bfs.md) specify alphabetical discovery, queue order and when to stop.
- [The checker](src/engine/bfs.ts) is a pure function. Replaying the short input keeps full answers, clicks and undo consistent.
- [The exercises](src/engine/exercises.ts) separate edges from screen coordinates. Moving a node visually cannot change the answer.
- [Unit tests](tests/unit/bfs.test.ts) compare each queue with a hand-calculated trace. [Browser tests](tests/e2e/practice.spec.ts) cover correction, keyboard interaction, language switching and narrow screens.

## Solo development

Use a short-lived feature branch. Link a task to the pull request, describe the change and include a reproducible check. Inspect the diff and CI results before merging. Keep the discussion focused on real decisions, bugs and follow-up work.
