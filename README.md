# TraceLab

TraceLab generates practice papers across 23 topics. It also checks BFS and recursive DFS answers on graphs you draw or paste. Enter a full visit order or choose one node at a time. TraceLab stops at the first mistake so you can correct it without restarting.

## Build a mixed practice paper

Choose **Question generator**, select one or more topics, set the difficulty and generate 1–50 questions. The cap controls the length of one paper. **New inputs** builds another set. Every paper shuffles the selected topics in rounds. If you ask for fewer questions than topics, TraceLab samples a subset. Within a paper the same topic never repeats the same input.

| Area | Topics | Example tasks |
| --- | --- | --- |
| Graphs | BFS, DFS, Dijkstra, Bellman-Ford, Prim, Kruskal | Trace a frontier, reconstruct a shortest route, give edge order and cost |
| Sorting | Insertion, selection, bubble, quick and merge sort | Give intermediate array states using the specified pass and pivot rules |
| Heaps and distribution sorts | Heapify, heap sort, counting sort, radix sort and bucket sort | Trace root moves, extractions, counts, digit passes and bucket arrivals |
| Search and hashing | Binary search, linear probing, double hashing | Trace indices and count collisions |
| Optimisation | 0/1 knapsack, longest common subsequence, matrix chain, activity selection | Fill selected DP cells, choose a split, identify an optimal schedule |

Try code `TL1-4ZSOV-N-3-16` with **Load paper** for an example with every topic. A code captures the chosen topics, count, level and seed. Students can reproduce the same questions independently. The same inputs can occur across different papers. The generator uses topic-specific question formats and runs the algorithms on each new input.

Use spaces or commas between values. Check your paper to see marks per field, reveal worked steps or retry missed questions. Valid alternative shortest paths and longest common subsequences are accepted. For Prim and Kruskal, enter the accepted edges in order. Either orientation of an undirected edge works.

**Download PDF** saves a printable worksheet with space to answer. **Download solutions PDF** appears after grading. Mixed paper responses stay in the current session and do not enter the graph study plan.

## Practise heaps and distribution sorts

In **Question generator**, choose **Practise the five new topics** and then **Generate paper**. This selects one question per new topic at your chosen difficulty. Load `TL1-4U6F4-5-3-7` to work through a reproducible set worth 12 marks. Older codes such as `TL1-5M9R-I-3-16` still load the original 18 topics.

- **Heapify** asks for the path of the original root through a min-heap or max-heap and the resulting array. Use zero-based indices.
- **Heap sort** asks for the bottom-up max-heap and the entire array after a specified extraction.
- **Counting sort** checks frequency, inclusive cumulative counts and output. The hard tier includes a key range starting below zero.
- **Radix sort** checks consecutive stable base-10 passes from the least significant digit. Missing leading digits count as zero.
- **Bucket sort** checks all bucket sizes, one bucket in arrival order and the sorted output. Keep empty buckets in the size vector.

Each array earns one mark. Enter values with spaces or commas, optionally in square brackets. After **Check paper** and confirmation, open **Show worked solution**. Use **Next step** or **Previous step** to replay the calculation. During heap extraction the tree shows only active elements. The green array cells show the sorted suffix. The solutions PDF lists the same states as text.

## Take a graph exam

Choose **Exam studio**. Start with the current graph, generate a new one or enter an exam code such as `EX-M-42`. A code reproduces a generated graph and its rules. Classmates can set their own time limits. To work from a worksheet, confirm the imported graph first and choose **Current graph**.

| Section | What to submit |
| --- | --- |
| Visit orders | BFS dequeue order and recursive DFS preorder from the start |
| Queue and stack | BFS front to back and DFS bottom to top after all forced returns |
| Shortest route | Number of edges and any shortest path, or a hyphen in both fields if unreachable |
| DFS timestamps | Parent, discovery time and finish time for the displayed vertices |
| DFS forest | Classify the displayed edges or count trees on an edgeless graph |
| Cycle check | A yes or no answer with a simple cycle, any topological order for a directed acyclic graph, or a hyphen for an undirected forest |

The first three sections use the reachable component. The last three use the entire graph. Start the DFS clock at 1 and advance once per entry and exit. Restart in the selected vertex order after a component ends. For an empty queue, stack or root parent, enter `-`. The exam uses fixed tie rules for reproducible tables. Flexible Solve settings default to ascending in the exam.

**Try the first graph.** With A as the start and ascending order, the first BFS queue is B C. The recursive DFS stack is A. Each field earns one mark. Flag a section to review later. Submit to see the score, explanations and examples, then retry just the missed sections without a timer.

Print a blank worksheet during a round or print the marked review after submission. An exam stays in this tab while you use the other views. A timed round continues in the background and locks at its deadline. By default, refreshing or closing the tab discards the active attempt. To resume later, enable **Remember exam and scores on this device** before leaving. This is a self-study tool. There is no proctoring, account or server-side grade storage.

## Build a study plan

1. Submit an exam, then choose **View study plan**. Every submission adds a result, including retries and single-section drills. The plan keeps the latest 20 results.
2. Each topic shows marks across its latest three submissions. A blank earns no marks, but the recommendation compares only attempted fields. It starts with the lowest accuracy, breaking ties by the number of errors. If there are no mistakes, it prioritises untried topics and unfinished work.
3. Choose any topic and a difficulty, then **Start focused drill**. The drill uses a fresh graph and only that section. Finish your current exam first. Print any review you need before starting another attempt.
4. With saving enabled, reopen **Exam studio** in the same browser to restore your latest exam, answers, flags and current section. The original time limit still applies. If time ran out, you will see the marked review. Your results are local to this browser and site. Private browsing or moving the offline file may prevent recovery.

Saving is optional and intended for a personal device. It stores the current exam and up to 20 score summaries. Switching it off removes the saved copy while keeping the current session. **Clear study data** deletes the current exam and study history after confirmation. The separate Practice lab history is unchanged.

## Share a paper

Use **Download PDF** for a printable blank exam. For a classmate who wants to reopen it in Exam studio, choose **Share editable paper (.json)**. You can use your own graph, a generated exam or a drill. The JSON contains vertices, edges, neighbour order, start and target, section names and a suggested time limit. It omits answers, marks, flags, answer keys and uploaded documents. Check vertex names before sharing.

The recipient chooses **Exam studio → Open paper**, selects the JSON file and checks the graph and time limit. Files are limited to 128 KB. TraceLab validates them and calculates answers again in the browser. The short EX code recreates the full generated paper. Use the file to preserve a specific subset of sections.

## Bring a question from your worksheet

1. Choose **+ My own graph**. Paste the edges below, leave **Directed** unchecked and choose **Use this graph**.
2. Select **DFS**, **Visit order**, **Ascending**, **Reachable nodes** and start at A.
3. Submit **A B C D E**. At step 3, DFS still needs to explore D from B. Correct the answer to **A B D C E**.
4. Switch to **BFS**. With the same graph, **A B C D E** now works. Choose **Shortest path**, set the target to E and try **A C D E**. The route through B works too.
5. Open **Reveal a worked solution** to inspect the parent, depth and queue or stack after each step.

```text
A B, A C, B D, C D, D E
```

The six built-in graphs are starting points. The checker computes answers from the current graph and settings. The Solve view resets on refresh. Exam saving is separate. No account or API key is required.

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

## Import a question

Choose **Import question** and paste a question like this one, or load the sample.

```text
Run DFS from A in ascending order on this undirected graph.
Edges: A-B, A-C, B-D, C-D, D-E
```

You can also import a PDF or a PNG, JPEG or WebP image up to 16 MB. Select a page, check the extracted text or choose **Read text** for a scan. **Find circles** looks for simple outlined nodes and straight connections. Check placeholder labels and arrow directions against the original. Mark missing circles and correct the graph before confirming.

**Review question** shows how the parser interpreted the exercise. It understands common English instructions with structured pairs, adjacency rows or binary matrices. Unusual wording, handwriting, crossing lines and faint scans may need manual entry. Use the graph editor for questions outside this grammar. Instructions and feedback in the original practice view also support Roman Urdu.

## Practise with feedback

- Open **Compare BFS & DFS** to play both searches on the same graph, inspect their frontiers or jump to the first different visit. For the example above, step 3 is C in BFS and D in DFS.
- In **Practice lab**, generate a question at one of three difficulty levels, take the daily exercise or open `DFS-Medium-Cycles-42`. A practice code reproduces the generated exercise without sharing your answers.
- After a mistake, choose **Practise this mistake**. Topics include queue order, backtracking, cycles, stopping and neighbour order. The first mistake or completion counts once per round. Using help can mark a round as assisted.
- Files and recognition stay in the browser. **Remember scores** keeps up to 50 recent results in local storage on this device. Use **Clear history** on a shared device.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci --ignore-scripts
npm run dev
```

## Verify a change

```sh
npm test
npm run build
./node_modules/.bin/playwright install chromium
npm run test:e2e
```

The build includes TypeScript checks. Playwright serves the production build. On Linux, install browser dependencies using `./node_modules/.bin/playwright install --with-deps chromium` if needed.

## Offline edition

Run `npm run portable` to build `portable/TraceLab-Day7.html`. Open it in a current desktop Chromium browser. The standalone page includes PDF rendering, the OCR worker and English model so it also works without a server. The regular web build loads the reader separately.

## Design

- [Graph input](src/engine/graph.ts) normalizes representations. [Question checks](src/engine/questions.ts) validate paths, levels, parents and snapshots.

- [Worked examples and rules](docs/bfs.md) specify alphabetical discovery, queue order and when to stop.
- [The traversal checker](src/engine/traverse.ts) is a pure function. Replaying the short input keeps full answers, clicks and undo consistent.
- [The exercises](src/engine/exercises.ts) separate edges from screen coordinates. Moving a node visually cannot change the answer.
- [Unit tests](tests/unit) compare each queue with a hand-calculated trace. [Browser tests](tests/e2e/practice.spec.ts) cover correction, keyboard interaction, language switching and narrow screens.

## Solo development

Use a short-lived feature branch. Link a task to the pull request, describe the change and include a reproducible check. Inspect the diff and CI results before merging. Keep the discussion focused on real decisions, bugs and follow-up work.


## Next development priorities

- Extend the study plan to mixed papers and let students save incomplete mixed sets.
- Support custom weighted graphs and step-by-step playback for the shortest-path and spanning-tree exercises.
- Add further topics with their own graders and worked examples, including Huffman coding and string matching.
- Collect classroom feedback, test accessibility with keyboard and screen readers and prepare a hosted release.
