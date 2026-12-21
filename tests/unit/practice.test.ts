import { it, expect } from 'vitest'
import {
  code,
  decode,
  generate,
  topics,
  difficulties,
  focusFor,
} from '../../src/engine/practice'
import { traverse } from '../../src/engine/traverse'
it('replays codes and verifies graph properties across 600 exercises', () => {
  for (const topic of topics)
    for (const level of difficulties)
      for (let seed = 0; seed < 40; seed++) {
        const c = { topic, level, seed, algorithm: 'BFS' as const }
        const { graph, rules } = generate(c)
        expect(decode(code(c))).toEqual(c)
        expect(generate(decode(code(c))).graph.edges).toEqual(graph.edges)
        const bfs = traverse(graph, rules, [], true)
        const dfs = traverse(graph, { ...rules, algorithm: 'DFS' }, [], true)
        expect(bfs.visits).toHaveLength(
          graph.labels.length - Number(topic === 'Stopping'),
        )
        expect(new Set(dfs.visits)).toEqual(new Set(bfs.visits))
        if (topic !== 'Stopping') expect(dfs.visits[2]).not.toBe(bfs.visits[2])
        if (topic === 'Cycles')
          expect(graph.edges.length).toBeGreaterThanOrEqual(graph.labels.length)
      }
})
it('respects error types and rejects invalid codes', () => {
  expect(focusFor('repeat', 'DFS')).toBe('Cycles')
  expect(focusFor('depth', 'DFS')).toBe('Backtracking')
  expect(() => decode('BFS-Easy-Cycles-9999999999')).toThrow()
})
