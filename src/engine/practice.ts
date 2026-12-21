import { parseGraph } from './graph'
import { initialRules, type Rules } from './traverse'
export const difficulties = ['Easy', 'Medium', 'Hard'] as const
export const topics = [
  'Queue order',
  'Backtracking',
  'Cycles',
  'Stopping',
  'Neighbour order',
] as const
export type Topic = (typeof topics)[number]
export type Level = (typeof difficulties)[number]
export type Challenge = {
  level: Level
  topic: Topic
  seed: number
  algorithm: Rules['algorithm']
}
export const freshSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]
export function code(c: Challenge) {
  return [c.algorithm, c.level, c.topic.replace(' ', '_'), c.seed].join('-')
}
export function decode(value: string): Challenge {
  const [algo, d, t, n, ...rest] = value.trim().toUpperCase().split('-')
  const level = difficulties.find((v) => v.toUpperCase() === d)
  const topic = topics.find((v) => v.replace(' ', '_').toUpperCase() === t)
  if (
    rest.length ||
    !level ||
    !topic ||
    !/^\d{1,10}$/.test(n ?? '') ||
    Number(n) > 4294967295 ||
    (algo !== 'BFS' && algo !== 'DFS')
  )
    throw new Error('Invalid practice code')
  return { algorithm: algo, level, topic, seed: Number(n) }
}

// The seed only determines question variation. Use integer operations for
// reproducible exercises on different platforms.
export function generate(c: Challenge) {
  let state = c.seed >>> 0
  const draw = (limit: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * limit)
  }
  const tier = difficulties.indexOf(c.level)
  const n = 5 + tier * 3 + draw(2)
  const pool = [...'ABCDEFGHJKLMNPQRSTUVWXYZ']
  const labels = Array.from(
    { length: n },
    () => pool.splice(draw(pool.length), 1)[0],
  )
  const edges: string[] = []
  const connect = (a: number, b: number) =>
    edges.push(labels[a] + ' ' + labels[b])
  // Both first-level branches lead deeper. BFS and DFS must diverge at visit 3.
  connect(0, 1)
  connect(0, 2)
  connect(1, 3)
  connect(2, 4)
  const limit = c.topic === 'Stopping' ? n - 1 : n
  if (limit === 4) edges.pop()
  for (let i = 5; i < limit; i++) connect(1 + draw(i - 1), i)
  const directed = tier === 2
  if (c.topic === 'Cycles' || tier > 0) {
    connect(3, directed ? 0 : 2)
    if (limit > 4) connect(1, 4)
  }
  if (directed) for (let i = 5; i < limit; i++) connect(i, draw(i))
  const graph = parseGraph('edges', edges.join(','), labels.join(' '), directed)
  const rules: Rules = {
    ...initialRules,
    algorithm: c.algorithm,
    start: labels[0],
    target: labels.at(-1)!,
    order: c.topic === 'Neighbour order' ? 'desc' : 'asc',
  }
  return { graph, rules }
}

export function focusFor(reason: string, algorithm: Rules['algorithm']): Topic {
  if (reason === 'repeat') return 'Cycles'
  if (reason === 'extra') return 'Stopping'
  if (reason === 'order') return 'Neighbour order'
  return algorithm === 'DFS' ? 'Backtracking' : 'Queue order'
}
export const coaching: Record<Topic, [string, string]> = {
  'Queue order': [
    'Keep siblings together. Children discovered on this turn join behind everyone already waiting.',
    'Naye neighbours ko pehle se maujood nodes ke baad lagayein.',
  ],
  Cycles: [
    'Mark nodes on discovery. A second route to a node does not create another turn.',
    'Node pehli baar milte hi mark karein. Doosra raasta uski doosri baari nahi banata.',
  ],
  Backtracking: [
    'Finish the current branch. Return to the closest ancestor that still has an unseen neighbour.',
    'Pehle yeh branch poori karein. Phir qareebi ancestor par lautain jiska neighbour baqi hai.',
  ],
  Stopping: [
    'For reachable-only questions, stop when no reachable work remains. Leave isolated nodes out.',
    'Reachable nodes poori hon to ruk jaayein. Akeli nodes shamil na karein.',
  ],
  'Neighbour order': [
    'Apply the chosen order to each new set of neighbours. Keep earlier work in place.',
    'Sirf naye neighbours ko di hui tarteeb dein. Purani nodes ki jagah barqarar rakhein.',
  ],
}
