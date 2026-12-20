import type { Exercise } from './exercises'

export type Reason = 'unknown' | 'extra' | 'repeat' | 'early' | 'unseen'
export type Failure = { node: string; reason: Reason }
export type Trace = {
  visits: string[]
  queues: string[][]
  failure?: Failure
}

export function parseAttempt(text: string): string[] {
  return Array.from(text.toUpperCase().replace(/[\s,→]+/g, ''))
}

// Replay the small exercise from scratch so undo and full submissions agree.
export function check(
  graph: Exercise,
  start: string,
  moves: readonly string[],
): Trace {
  const adjacent = new Map(
    Object.keys(graph.positions).map((label) => [label, [] as string[]]),
  )
  if (!adjacent.has(start)) throw new Error('Unknown start vertex')
  for (const [a, b] of graph.edges) {
    adjacent.get(a)!.push(b)
    adjacent.get(b)!.push(a)
  }

  const queue = [start]
  const discovered = new Set(queue)
  const visits: string[] = []
  const queues = [[start]]
  for (const node of moves) {
    if (node !== queue[0]) {
      let reason: Reason
      if (!adjacent.has(node)) reason = 'unknown'
      else if (!queue.length) reason = 'extra'
      else if (visits.includes(node)) reason = 'repeat'
      else if (discovered.has(node)) reason = 'early'
      else reason = 'unseen'
      return { visits, queues, failure: { node, reason } }
    }

    visits.push(queue.shift()!)
    for (const next of adjacent.get(node)!.sort((a, b) => a.localeCompare(b, 'en'))) {
      if (discovered.has(next)) continue
      discovered.add(next)
      queue.push(next)
    }
    queues.push([...queue])
  }
  return { visits, queues }
}
