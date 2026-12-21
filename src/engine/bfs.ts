import type { Exercise } from './exercises'
import { fromExercise } from './graph'
import { traverse, initialRules } from './traverse'

// Keep the original exercise API and its hand-worked reference fixtures.
export type Reason = 'unknown' | 'extra' | 'repeat' | 'early' | 'unseen'
export function parseAttempt(text: string) {
  return Array.from(text.toUpperCase().replace(/[\s,→]+/g, ''))
}
export function check(
  graph: Exercise,
  start: string,
  moves: readonly string[],
) {
  if (!Object.hasOwn(graph.positions, start))
    throw new Error('Unknown start vertex')
  const result = traverse(
    fromExercise(graph),
    { ...initialRules, start },
    moves,
  )
  if (result.failure?.reason === 'order' || result.failure?.reason === 'depth')
    throw new Error('Unexpected DFS error')
  return {
    visits: result.visits,
    queues: result.frames.map((f) => f.frontier),
    failure: result.failure && {
      node: result.failure.node,
      reason: result.failure.reason,
    },
  }
}
