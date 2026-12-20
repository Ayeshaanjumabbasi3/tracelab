import { describe, expect, it } from 'vitest'
import { check, parseAttempt } from '../../src/engine/bfs'
import { exercises } from '../../src/engine/exercises'

// Manually calculated. The final empty string is the exhausted queue.
const cases = [
  ['ABCDEF', ['A', 'BC', 'CDE', 'DEF', 'EF', 'F', ''], 'ABD', 'early'],
  ['ABCDE', ['A', 'BC', 'CD', 'D', 'E', ''], 'ABA', 'repeat'],
  ['ABC', ['A', 'B', 'C', ''], 'ABCD', 'extra'],
  ['ABCDFE', ['A', 'BCD', 'CDF', 'DFE', 'FE', 'E', ''], 'ABCDE', 'early'],
  ['EDCBA', ['E', 'D', 'C', 'B', 'A', ''], 'EDB', 'unseen'],
  ['D', ['D', ''], 'DA', 'extra'],
] as const

cases.forEach(([order, queues, wrong, reason], i) => {
  const graph = exercises[i]
  const run = (input: string) => check(graph, graph.start, [...input])
  describe(graph.name, () => {
    it('matches every queue in the reference trace', () => {
      expect(run(order)).toEqual({
        visits: [...order],
        queues: queues.map((q) => [...q]),
      })
    })
    it('stops at the mistake and preserves the last valid state', () => {
      expect(run(wrong + 'ABC')).toEqual({
        ...run(wrong.slice(0, -1)),
        failure: { node: wrong.at(-1), reason },
      })
    })
  })
})

it('handles every starting point and reaches exactly its connected component', () => {
  for (const graph of exercises) {
    for (const start of Object.keys(graph.positions)) {
      const reachable = new Set([start])
      // Independent connectivity oracle using repeated edge scans.
      for (let n = 0; n < Object.keys(graph.positions).length; n++) {
        for (const [a, b] of graph.edges) {
          if (reachable.has(a)) reachable.add(b)
          if (reachable.has(b)) reachable.add(a)
        }
      }
      const moves: string[] = []
      for (let n = 0; n < reachable.size; n++) {
        const waiting = check(graph, start, moves).queues.at(-1)!
        expect(new Set(waiting).size).toBe(waiting.length)
        moves.push(waiting[0])
      }
      expect(new Set(moves)).toEqual(reachable)
      expect(check(graph, start, moves).queues.at(-1)).toEqual([])
    }
  }
})

it('normalizes compact or separated answers and retains invalid symbols for feedback', () => {
  expect(parseAttempt('a, b → CD\n E')).toEqual([...'ABCDE'])
  expect(check(exercises[0], 'A', parseAttempt('A ?')).failure).toEqual({
    node: '?',
    reason: 'unknown',
  })
  expect(() => check(exercises[0], 'Z', [])).toThrow('Unknown start')
})
