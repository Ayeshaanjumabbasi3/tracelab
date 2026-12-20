import { it, expect } from 'vitest'
import { parseGraph, readAnswer } from '../../src/engine/graph'
import { traverse, initialRules, type Rules } from '../../src/engine/traverse'

it('loads equivalent directed graphs from three representations', () => {
  const g = parseGraph('edges', 'A -> B, A C; C B', 'A B C', true)
  expect(parseGraph('list', 'A: B C; B:; C: B', 'A B C', true)).toEqual(g)
  expect(parseGraph('matrix', '011;000;010', 'A B C', true)).toEqual(g)
  expect(traverse(g, { ...initialRules, start: 'B' }, [], true).visits).toEqual(
    ['B'],
  )
})
it('compares numeric labels naturally and keeps multi-character tokens intact', () => {
  const g = parseGraph('edges', 'S 10, S 2, 2 X_1, S 2, S S', '', false)
  expect(readAnswer('S→2,10 X_1', g)).toEqual(['S', '2', '10', 'X_1'])
  expect(traverse(g, { ...initialRules, start: 'S' }, [], true).visits).toEqual(
    ['S', '2', '10', 'X_1'],
  )
  expect(g.edges).toHaveLength(4)
})
it('rejects malformed or ambiguous inputs', () => {
  expect(() => parseGraph('edges', 'A -> B', '', false)).toThrow('Directed')
  expect(() => parseGraph('matrix', '01;00', '', false)).toThrow('symmetric')
  expect(() => parseGraph('matrix', '0 2;0 0', '', true)).toThrow('values')
  expect(() => parseGraph('edges', 'A B C', '', false)).toThrow('pair')
  expect(() => parseGraph('list', 'A:B;A:C', '', false)).toThrow('Combine')
  expect(() =>
    parseGraph(
      'edges',
      '',
      Array.from({ length: 61 }, (_, i) => i).join(' '),
      false,
    ),
  ).toThrow('60')
})
const g = parseGraph('edges', 'A C, A B, B E, B D, C F', 'G', false)
function run(opts: Partial<Rules>, trace?: string) {
  return traverse(
    g,
    { ...initialRules, ...opts },
    [...(trace ?? '')],
    trace === undefined,
  )
}
it('uses ascending, descending and input order, with an isolated vertex', () => {
  expect(run({}).visits.join('')).toBe('ABCDEF')
  expect(run({ order: 'listed' }).visits.join('')).toBe('ACBFED')
  expect(run({ order: 'desc', scope: 'all' }).visits.join('')).toBe('ACBFEDG')
  expect(run({ scope: 'target', target: 'B' }).visits.join('')).toBe('AB')
})
it('accepts alternate sibling permutations but keeps parent groups together', () => {
  expect(run({ order: 'any' }, 'ABCEDF').failure).toBeUndefined()
  expect(run({ order: 'any' }, 'ACBFDE').failure).toBeUndefined()
  expect(run({ order: 'any' }, 'ABCF').failure?.reason).toBe('early')
  expect(run({}, 'AC').failure?.reason).toBe('early')
})
it('backtracks before the next DFS discovery and records finishing order', () => {
  const r = run({ algorithm: 'DFS' })
  expect(r.visits.join('')).toBe('ABDECF')
  expect(r.frames.at(-1)?.finished.join('')).toBe('DEBFCA')
  expect(r.frames[3].frontier).toEqual(['A', 'B'])
  expect(
    run({ algorithm: 'DFS', order: 'any' }, 'ACFBED').failure,
  ).toBeUndefined()
  expect(run({ algorithm: 'DFS', order: 'any' }, 'ABC').failure?.reason).toBe(
    'depth',
  )
  expect(
    run({ algorithm: 'DFS', scope: 'target', target: 'E' }).visits.join(''),
  ).toBe('ABDE')
})

it('respects an undirected shortcut even when the edge was entered backwards', () => {
  const shortcut = parseGraph(
    'edges',
    'A C, A B, B E, B D, C F, D A',
    '',
    false,
  )
  expect(
    traverse(
      shortcut,
      { ...initialRules, order: 'listed' },
      [],
      true,
    ).visits.join(''),
  ).toBe('ACBDFE')
  expect(
    traverse(shortcut, { ...initialRules, order: 'any' }, [...'ABCE']).failure
      ?.reason,
  ).toBe('early')
})

it('honours each undirected adjacency row even if a reverse edge was seen earlier', () => {
  const g = parseGraph('list', 'A: B; B: C A; C: B', '', false)
  expect(
    traverse(
      g,
      { ...initialRules, start: 'B', order: 'listed' },
      [],
      true,
    ).visits.join(''),
  ).toBe('BCA')
})
it('can restart in a different component with flexible ordering', () => {
  const g = parseGraph('edges', 'A B, C D', 'X', false)
  for (const algorithm of ['BFS', 'DFS'] as const) {
    const r = traverse(
      g,
      { ...initialRules, algorithm, scope: 'all', order: 'any' },
      [...'ABDCX'],
    )
    expect(r.failure).toBeUndefined()
    expect(r.frames.at(-1)?.choices).toEqual([])
  }
})

it('matches independent BFS and recursive DFS on all 64 simple four-vertex graphs', () => {
  const edges = ['A B', 'A C', 'A D', 'B C', 'B D', 'C D']
  for (let mask = 0; mask < 64; mask++) {
    const g = parseGraph(
      'edges',
      edges.filter((_, i) => mask & (1 << i)).join(','),
      'A B C D',
      false,
    )
    for (const start of g.labels) {
      const bfs = [start],
        dfs: string[] = [],
        post: string[] = []
      const walk = (n: string) => {
        dfs.push(n)
        for (const child of g.adjacent.get(n)!)
          if (!dfs.includes(child)) walk(child)
        post.push(n)
      }
      walk(start)
      for (let i = 0; i < bfs.length; i++)
        for (const child of g.adjacent.get(bfs[i])!)
          if (!bfs.includes(child)) bfs.push(child)
      expect(traverse(g, { ...initialRules, start }, [], true).visits).toEqual(
        bfs,
      )
      const r = traverse(
        g,
        { ...initialRules, start, algorithm: 'DFS' },
        [],
        true,
      )
      expect(r.visits).toEqual(dfs)
      expect(r.frames.at(-1)?.finished).toEqual(post)
    }
  }
})
