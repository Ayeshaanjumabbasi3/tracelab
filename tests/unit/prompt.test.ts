import { expect, it } from 'vitest'
import { interpret } from '../../src/engine/prompt'

it('extracts directed pairs, goal and order from an exam prompt', () => {
  const q = interpret(
    'Run DFS starting at B until D in descending order. Directed edges: (A,B), (B,C), (C,D).',
  )
  expect(q.rules).toMatchObject({
    algorithm: 'DFS',
    start: 'B',
    target: 'D',
    order: 'desc',
    scope: 'target',
  })
  expect(q.graph.adjacent.get('B')).toEqual(['C'])
})
it('understands path, level, postorder, queue and matrix exercises', () => {
  expect(
    interpret('Find the shortest path from S to T. Edges: S-A, A-T').task,
  ).toBe('path')
  expect(interpret('BFS level 2 from A\nA: B C\nB: D').step).toBe(2)
  expect(interpret('DFS postorder from A. Edges: A B, B C').task).toBe('finish')
  const q = interpret('BFS queue after step 2 from 1\n010\n101\n010')
  expect(q.task).toBe('frontier')
  expect(q.step).toBe(2)
})
it('rejects unsupported requests and inconsistent inputs before grading', () => {
  for (const q of [
    'BFS from Z. Edges: A B',
    'DFS and BFS. Edges: A B',
    'Weighted edges: A B',
    'DFS from A',
    'Undirected edges: A -> B',
  ])
    expect(() => interpret(q)).toThrow()
})
it('repairs collapsed OCR pairs with an explicit review note', () => {
  const q = interpret('BFS from A.\nEdges: AB,BC')
  expect(q.notes.join(' ')).toContain('two-letter pairs')
  expect(q.graph.edges).toEqual([
    ['A', 'B'],
    ['B', 'C'],
  ])
})
it('allows isolated roots and does not treat a label prefix as a target', () => {
  const q = interpret('DFS from TOM.\nVertices: TOM K\nEdges:')
  expect(q.rules.scope).toBe('reachable')
  expect(q.graph.edges).toEqual([])
})

it('asks for the missing snapshot step instead of grading a visit order', () => {
  expect(() => interpret('BFS queue from A. Edges: A B')).toThrow(
    'Specify a step',
  )
  expect(
    interpret('BFS queue after step 0 starting with node A. Edges: A B').step,
  ).toBe(0)
})

it('does not grade a snapshot beyond a disconnected traversal', () => {
  expect(() =>
    interpret('BFS queue after step 3 from A. Edges: A B, C D'),
  ).toThrow('reachable')
})
