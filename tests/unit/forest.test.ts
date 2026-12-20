import { it, expect } from 'vitest'
import { parseGraph } from '../../src/engine/graph'
import { initialRules, traverse } from '../../src/engine/traverse'
import { forest, isCycle, isTopological } from '../../src/engine/forest'

it('distinguishes directed tree, forward, back and cross edges', () => {
  const g = parseGraph('edges', 'A B,B C,C A,A C,D B', '', true)
  const f = forest(g, initialRules)
  expect(f.edges.map((e) => e.kind)).toEqual([
    'tree',
    'tree',
    'back',
    'forward',
    'cross',
  ])
  expect(f.stamps.get('A')).toEqual({ enter: 1, exit: 6, parent: null })
  expect(f.finish).toEqual(['C', 'B', 'A', 'D'])
  expect(isCycle(g, f.cycle)).toBe(true)
  expect(isCycle(g, ['C', 'A', 'C'])).toBe(true)
  expect(isCycle(g, ['A', 'B', 'A'])).toBe(false)
})
it('handles undirected reverse edges, self-loops and isolated roots', () => {
  const g = parseGraph('edges', 'B A,C B,A C', 'X', false)
  expect(forest(g, initialRules).edges.map((e) => e.kind)).toEqual([
    'tree',
    'tree',
    'back',
  ])
  expect(isCycle(g, ['B', 'A', 'B'])).toBe(false)
  expect(isCycle(g, forest(g, initialRules).cycle)).toBe(true)
  const loop = parseGraph('edges', 'X X', 'A', true)
  expect(forest(loop, initialRules).cycle).toEqual(['X', 'X'])
  expect(isCycle(loop, ['X', 'X'])).toBe(true)
})
it('accepts alternative topological sorts and checks every vertex', () => {
  const g = parseGraph('edges', 'A C,B C', 'D', true)
  expect(isTopological(g, [...'BDAC'])).toBe(true)
  for (const o of ['ABC', 'ABCC', 'CADB'])
    expect(isTopological(g, [...o])).toBe(false)
})
it('checks every directed graph on three vertices against traversal and all topological permutations', () => {
  const labels = [...'ABC']
  const pairs = labels.flatMap((a) => labels.map((b) => a + ' ' + b))
  const permutations = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA']
  const rules = { ...initialRules, scope: 'all', algorithm: 'DFS' } as const
  for (let mask = 0; mask < 512; mask++) {
    const g = parseGraph(
      'edges',
      pairs.filter((_, i) => mask & (1 << i)).join(','),
      'A B C',
      true,
    )
    const f = forest(g, rules)
    const oracle = permutations.some((s) =>
      g.edges.every(([a, b]) => s.indexOf(a) < s.indexOf(b)),
    )
    expect(f.cycle.length === 0).toBe(oracle)
    expect(
      oracle ? isTopological(g, [...f.finish].reverse()) : isCycle(g, f.cycle),
    ).toBe(true)
    const trace = traverse(g, rules, [], true)
    expect(trace.visits).toEqual([...f.stamps.keys()])
    expect(trace.frames.at(-1)?.finished).toEqual(f.finish)
  }
})
