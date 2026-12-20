import { readAnswer, type Graph } from './graph'
import { traverse, type Rules } from './traverse'

export type Task =
  'visit' | 'path' | 'distance' | 'level' | 'finish' | 'frontier' | 'parent'
export type Query = { task: Task; step: number; vertex: string }
export function evaluate(g: Graph, r: Rules, q: Query, text: string) {
  const { task, vertex, step } = q
  const trace = traverse(g, { ...r, scope: 'reachable' }, [], true)
  const answer = readAnswer(text, g)
  const empty = text.trim() === '-'
  const raw = text.trim().toUpperCase()
  const depth = trace.depths.get(vertex)
  let values: string[] = []
  let correct = false
  if (task === 'path') {
    if (depth !== undefined) {
      let n: string | null = vertex
      while (n !== null) {
        values.unshift(n)
        n = trace.parents.get(n)!
      }
    }
    // A shortest path is valid even when a different parent won the BFS tie.
    correct =
      depth === undefined
        ? empty
        : answer.length === depth + 1 &&
          answer[0] === r.start &&
          answer.at(-1) === vertex &&
          answer.every(
            (n, i) => !i || g.adjacent.get(answer[i - 1])?.includes(n),
          )
  } else if (task === 'distance') {
    values = depth === undefined ? [] : [String(depth)]
    correct = raw === (values[0] ?? '-')
  } else if (task === 'parent') {
    const p = trace.parents.get(vertex)
    values = p ? [p] : []
    correct = raw === (p ?? '-')
  } else if (task === 'level') {
    values = trace.visits.filter((n) => trace.depths.get(n) === step)
    correct = values.length
      ? values.length === answer.length &&
        values.every((n) => answer.includes(n))
      : empty
  } else {
    values =
      task === 'finish'
        ? trace.frames.at(-1)!.finished
        : (trace.frames[step]?.frontier ?? [])
    correct = values.length ? values.join(' ') === answer.join(' ') : empty
  }
  return {
    correct,
    expected: values.join(' ') || '-',
    length: trace.visits.length,
  }
}
