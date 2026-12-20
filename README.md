# TraceLab

TraceLab checks BFS and recursive DFS answers on graphs you draw or paste. Enter a full visit order or choose one node at a time. TraceLab stops at the first mistake so you can correct it without restarting.

## Bring a question from your worksheet

1. Choose **+ My own graph**. Paste the edges below, leave **Directed** unchecked and choose **Use this graph**.
2. Select **DFS**, **Visit order**, **Ascending**, **Reachable nodes** and start at A.
3. Submit **A B C D E**. At step 3, DFS still needs to explore D from B. Correct the answer to **A B D C E**.
4. Switch to **BFS**. With the same graph, **A B C D E** now works. Choose **Shortest path**, set the target to E and try **A C D E**. The route through B works too.
5. Open **Reveal a worked solution** to inspect the parent, depth and queue or stack after each step.

```text
A B, A C, B D, C D, D E
```

The six built-in graphs are starting points. The checker computes answers from the current graph and settings. The session stays in the browser and resets on refresh. No account or API key is required.

## Supported questions

| Question | BFS | DFS |
| --- | --- | --- |
| Visit order | Dequeue order | Recursive preorder |
| Frontier after step k | Queue, front first | Active calls, bottom first, after backtracking |
| Tree parent | First to discover the target | First to discover the target |
| Shortest path and distance | Any shortest path, or its edge count | — |
| Nodes at level k | In any order, start at level 0 | — |
| Finish order | — | Recursive postorder |

Choose ascending, descending, input order or **Any valid order** for visits. With flexible ties, BFS preserves parent groups and DFS must exhaust a branch before returning. A worked solution shows just one valid ordering. For visit questions, choose reachable nodes, a complete traversal forest or a stop at the selected target. Other questions use the reachable component. A dash means empty, absent or unreachable.

## Input formats

- **Edge list** accepts pairs such as `A B, A C`. For directed graphs, `A -> B` is also valid.
- **Adjacency list** accepts rows such as `A: C B`. Put each source on a new line. Explicit neighbour order takes priority over implied reverse edges.
- **Adjacency matrix** accepts a square binary matrix. Supply names in row order or use default labels 1 through N. Undirected matrices must be symmetric.
- **Draw** by entering vertex names and selecting pairs to toggle edges. The first selection is the source for directed edges. Editing edges switches to edge list format.

Use up to 60 vertices. Labels use 1–8 ASCII letters, digits or underscores and are case-insensitive. Include isolated labels in **Vertices**. Separate multi-character labels in answers with spaces or commas. Graphs are unweighted. Repeated edges collapse. Loops do not trigger repeat visits.

The editor takes structured graph input. A photograph or free-form exam paragraph must first be represented as vertices, edges and rules. English and Roman Urdu are available for instructions and feedback. Some editor validation messages and technical labels are in English.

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

- [Graph input](src/engine/graph.ts) normalizes representations. [Question checks](src/engine/questions.ts) validate paths, levels, parents and snapshots.

- [Worked examples and rules](docs/bfs.md) specify alphabetical discovery, queue order and when to stop.
- [The traversal checker](src/engine/traverse.ts) is a pure function. Replaying the short input keeps full answers, clicks and undo consistent.
- [The exercises](src/engine/exercises.ts) separate edges from screen coordinates. Moving a node visually cannot change the answer.
- [Unit tests](tests/unit) compare each queue with a hand-calculated trace. [Browser tests](tests/e2e/practice.spec.ts) cover correction, keyboard interaction, language switching and narrow screens.

## Solo development

Use a short-lived feature branch. Link a task to the pull request, describe the change and include a reproducible check. Inspect the diff and CI results before merging. Keep the discussion focused on real decisions, bugs and follow-up work.
