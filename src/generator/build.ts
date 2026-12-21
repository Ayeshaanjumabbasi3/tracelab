import { Random, type Builder, type Problem, type Worksheet } from './model'
import { walk, mst, routes } from './networks'
import { binary, probing, sortProblem } from './arrays'
import { knapsack, lcs, matrix, activities } from './optimisation'

import { heapifyProblem, heapSortProblem } from './heap'
import { countingProblem } from './counting'
import { radixProblem, bucketProblem } from './distribution'

import { coding, fractional, jobs, coins } from './greedy'
import { methods, matching } from './matching'
const heapGroup = 'Heaps & distribution sorts'
// Append new entries so existing codes keep the same topic positions.
export const catalogue: readonly [string, string, Builder][] = [
  ['Graphs', 'BFS', (r, t) => walk(r, t, false)],
  ['Graphs', 'DFS', (r, t) => walk(r, t, true)],
  ['Graphs', 'Dijkstra', (r, t) => routes(r, t, false)],
  ['Graphs', 'Bellman-Ford', (r, t) => routes(r, t, true)],
  ['Graphs', 'Prim', (r, t) => mst(r, t, true)],
  ['Graphs', 'Kruskal', (r, t) => mst(r, t, false)],
  ['Sorting', 'Insertion sort', (r, t) => sortProblem(r, t, 'Insertion sort')],
  ['Sorting', 'Bubble sort', (r, t) => sortProblem(r, t, 'Bubble sort')],
  ['Sorting', 'Selection sort', (r, t) => sortProblem(r, t, 'Selection sort')],
  ['Sorting', 'Quick sort', (r, t) => sortProblem(r, t, 'Quick sort')],
  ['Sorting', 'Merge sort', (r, t) => sortProblem(r, t, 'Merge sort')],
  ['Search & hashing', 'Binary search', binary],
  ['Search & hashing', 'Linear probing', (r, t) => probing(r, t, false)],
  ['Search & hashing', 'Double hashing', (r, t) => probing(r, t, true)],
  ['Optimisation', '0/1 knapsack', knapsack],
  ['Optimisation', 'Longest common subsequence', lcs],
  ['Optimisation', 'Matrix chain', matrix],
  ['Optimisation', 'Activity selection', activities],
  [heapGroup, 'Heapify', heapifyProblem],
  [heapGroup, 'Heap sort', heapSortProblem],
  [heapGroup, 'Counting sort', countingProblem],
  [heapGroup, 'Radix sort', radixProblem],
  [heapGroup, 'Bucket sort', bucketProblem],
  ['Greedy algorithms', 'Huffman coding', coding],
  ['Greedy algorithms', 'Fractional knapsack', fractional],
  ['Greedy algorithms', 'Job sequencing', jobs],
  ['Greedy algorithms', 'Coin change', coins],
  ...methods.map((method): [string, string, Builder] => [
    'String matching',
    method,
    (r, t) => matching(r, t, method),
  ]),
]
export const heapMask = catalogue.reduce(
  (mask, [group], i) => (group === heapGroup ? mask | (1 << i) : mask),
  0,
)
export const levels = ['Easy', 'Medium', 'Hard', 'Mixed']
export const allMask = 2 ** catalogue.length - 1
export type Spec = { mask: number; count: number; level: number; seed: number }
export const maxCount = 50
export function code(s: Spec) {
  return [
    'TL1',
    ...[s.mask, s.count, s.level, s.seed].map((n) =>
      n.toString(36).toUpperCase(),
    ),
  ].join('-')
}
export function readCode(value: string): Spec {
  const parts = value.trim().toUpperCase().split('-')
  if (
    parts.length === 5 &&
    parts[0] === 'TL1' &&
    parts.slice(1).every((s) => /^[A-Z0-9]{1,7}$/.test(s))
  ) {
    const [mask, count, level, seed] = parts
      .slice(1)
      .map((s) => Number.parseInt(s, 36))
    if (
      mask > 0 &&
      mask <= allMask &&
      count >= 1 &&
      count <= maxCount &&
      level < levels.length &&
      seed <= 4294967295
    )
      return { mask, count, level, seed }
  }
  throw new Error('Enter a valid TL1 paper code.')
}
export function buildPaper(spec: Spec): Worksheet {
  const { mask, count, level, seed } = readCode(code(spec))
  const r = new Random(seed)
  const pool = catalogue.filter((_, i) => mask & (1 << i))
  const questions: Problem[] = []
  const signatures = new Set<string>()
  // Each shuffled round includes every chosen topic before any topic repeats.
  while (questions.length < count) {
    for (const [, title, generate] of r.shuffle(pool)) {
      let accepted = false
      for (let i = 0; i < 64 && !accepted; i++) {
        const q = generate(r, level === 3 ? r.int(0, 2) : level)
        const key = title + q.data.join('|')
        if (signatures.has(key)) continue
        signatures.add(key)
        questions.push(q)
        accepted = true
      }
      if (!accepted)
        throw new Error('Could not find distinct inputs. Generate a new paper.')
      if (questions.length === count) break
    }
  }
  return {
    title: 'Algorithm practice',
    subtitle: levels[level] + '  /  ' + count + ' questions  /  ' + code(spec),
    questions,
  }
}
