import { it, expect } from 'vitest'
import {
  allMask,
  buildPaper,
  catalogue,
  code,
  readCode,
} from '../../src/generator/build'
import { sorting } from '../../src/generator/arrays'
import { spanning, shortest } from '../../src/generator/networks'
import { Random } from '../../src/generator/model'
it('builds 150 distinct exercises per topic and checks every generated answer', () => {
  for (const [, title, gen] of catalogue) {
    const inputs = new Set<string>()
    const r = new Random(117)
    for (let i = 0; i < 150; i++) {
      const q = gen(r, i % 3)
      inputs.add(q.data.join('|'))
      expect(q.title).toBe(title)
      for (const f of q.fields) {
        expect(f.check(f.example)).toBe(true)
        expect(f.check('')).toBe(false)
      }
    }
    expect(inputs.size, title).toBe(150)
  }
}, 30000)
it('replays exact papers, balances topics and blocks corrupt codes', () => {
  const settings = { mask: allMask, count: 50, level: 3, seed: 4294967295 }
  const a = buildPaper(settings)
  const b = buildPaper(readCode(code(settings)))
  expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  expect(
    new Set(a.questions.slice(0, catalogue.length).map((q) => q.title)).size,
  ).toBe(catalogue.length)
  expect(buildPaper({ ...settings, seed: 7 }).questions[0].data).not.toEqual(
    a.questions[0].data,
  )
  for (const v of ['TL1-0-1-1-1', 'TL1-1-0-1-0', 'TL1-1-999-1-0', 'EX-M-42'])
    expect(() => readCode(v)).toThrow()
})
it('generates a full 50-question paper focused on each individual topic', () => {
  for (const [i, [, title]] of catalogue.entries()) {
    const q = buildPaper({ mask: 1 << i, count: 50, level: 0, seed: i })
    expect(q.questions.every((v) => v.title === title)).toBe(true)
    expect(new Set(q.questions.map((v) => v.data.join('|'))).size).toBe(50)
  }
})
it('computes minimum spanning trees and shortest paths from independent fixtures', () => {
  const nodes = [...'ABCD'],
    edges = [
      { a: 'A', b: 'B', weight: 7 },
      { a: 'A', b: 'C', weight: 2 },
      { a: 'C', b: 'B', weight: 1 },
      { a: 'B', b: 'D', weight: 3 },
      { a: 'C', b: 'D', weight: 5 },
    ]
  const g = { nodes, edges, directed: false }
  expect(spanning(g, true).total).toBe(6)
  expect(spanning(g, false).total).toBe(6)
  expect([...shortest(g, 'A').dist.values()]).toEqual([0, 3, 2, 6])
  edges[2].weight = -2
  expect([...shortest({ ...g, directed: true }, 'A').dist.values()]).toEqual([
    0, 0, 2, 3,
  ])
})
it('distinguishes pass conventions and keeps the full sorted output', () => {
  for (const name of [
    'Quick sort',
    'Bubble sort',
    'Insertion sort',
    'Selection sort',
    'Merge sort',
  ] as const)
    expect(sorting([9, 8, 1, 7, 2, 4], name).at(-1)).toEqual([1, 2, 4, 7, 8, 9])
  expect(sorting([3, 4, 1, 2], 'Quick sort')[0]).toEqual([1, 2, 3, 4])
})
