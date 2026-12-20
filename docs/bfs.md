# TraceLab · BFS rules v1

An exercise is a simple undirected graph with single capital letters as labels.
The student picks a start and predicts the **dequeue** order. Every vertex is in
one of three states — unseen, waiting or visited.

1. Mark the start as discovered and enqueue it.
2. Accept only the front of the queue. Remove it and add it to the visit history.
3. Inspect its neighbours alphabetically. Discover and enqueue each unseen
   neighbour immediately. Leave the existing queue order alone.
4. Finish when the queue empties. Do not jump to another component.

When grading a sequence, preserve the correct prefix and stop at the first
error. A partial prefix is progress. Distinguish an unknown label, a repeat,
an unseen node, a queued node taken too early and an extra step after completion.
An invalid choice never changes the queue.

## Worked examples

These are manual reference traces. Each queue column begins **before** the
first step. A dash means empty. Two letters such as AB denote an edge.

| Exercise | Edges | Start | Visits | Queue after each step | Example mistake |
| --- | --- | --- | --- | --- | --- |
| Shared neighbour | AB AC BD BE CE CF | A | ABCDEF | A → BC → CDE → DEF → EF → F → – | ABD skips C |
| Cycle | AB AC BD CD DE | A | ABCDE | A → BC → CD → D → E → – | ABA repeats A |
| Two islands | AB BC DE EF | A | ABC | A → B → C → – | ABCD crosses a gap |
| Fork | AC AB AD CE BF | A | ABCDFE | A → BCD → CDF → DFE → FE → E → – | ABCDE skips F |
| Reverse path | AB BC CD DE | E | EDCBA | E → D → C → B → A → – | EDB reaches B too early |
| Isolated start | AB BC CA | D | D | D → – | DA adds an extra step |

In the fork, F waits ahead of E even though E is alphabetically earlier. Sort
only newly encountered neighbours, never the entire queue. In the first graph
both B and C connect to E. Discovering E at enqueue time prevents duplicates.
