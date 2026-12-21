import { expect, it } from 'vitest'
import { buildPaper, heapMask, readCode } from '../../src/generator/build'
import { heapify, heapSort } from '../../src/generator/heap'
import { counting } from '../../src/generator/counting'
import { buckets, radix } from '../../src/generator/distribution'
import { Random } from '../../src/generator/model'

it('chooses the correct child for both heap directions and stops on equality', () => {
  const input = [1, 8, 10, 5, 7, 9]
  expect(heapify(input, 'max')).toMatchObject({
    path: [0, 2, 5],
    list: [10, 8, 9, 5, 7, 1],
  })
  expect(input[0]).toBe(1)
  expect(heapify([12, 1, 4, 3, 2], 'min')).toMatchObject({
    path: [0, 1, 4],
    list: [1, 2, 4, 3, 12],
  })
  expect(heapify([4, 4, 3], 'max').path).toEqual([0])
})
it('keeps the sorted suffix while restoring the active heap', () => {
  const { built, extractions } = heapSort([4, 10, 3, 5, 1])
  expect(built).toEqual([10, 5, 3, 4, 1])
  expect(extractions[0]).toEqual([5, 4, 3, 1, 10])
  expect(extractions[1]).toEqual([4, 1, 3, 5, 10])
  expect(extractions.at(-1)).toEqual([1, 3, 4, 5, 10])
})
it('distinguishes cumulative counts from frequencies in an offset range', () => {
  expect(counting([0, -2, 0, 1, -2], -2, 2)).toMatchObject({
    counts: [2, 0, 2, 1, 0],
    prefix: [2, 2, 4, 5, 5],
    output: [-2, -2, 0, 0, 1],
  })
})
it('keeps equal-digit keys stable across successive radix passes', () => {
  expect(
    radix([170, 45, 75, 90, 802, 24, 2, 66])
      .map((f) => f.values)
      .slice(1),
  ).toEqual([
    [170, 90, 802, 2, 24, 45, 75, 66],
    [802, 2, 24, 45, 66, 170, 75, 90],
    [2, 24, 45, 66, 75, 90, 170, 802],
  ])
})
it('assigns boundaries and retains unsorted arrivals even when bins are empty', () => {
  expect(buckets([19, 10, 9, 10, 30], 4, 10)).toMatchObject({
    counts: [1, 3, 0, 1],
    bins: [[9], [19, 10, 10], [], [30]],
    output: [9, 10, 10, 19, 30],
  })
})
it('agrees with independent numeric sorting on 300 inputs including repeated keys', () => {
  const r = new Random(71)
  for (let i = 0; i < 300; i++) {
    const list = Array.from({ length: r.int(2, 20) }, () => r.int(0, 59))
    const sorted = [...list].sort((a, b) => a - b)
    expect(heapSort(list).extractions.at(-1)).toEqual(sorted)
    expect(counting(list, 0, 59).output).toEqual(sorted)
    expect(radix(list).at(-1)?.values).toEqual(sorted)
    expect(buckets(list, 6, 10).output).toEqual(sorted)
  }
})
it('reopens the original 18-topic paper with the same first problem', () => {
  const old = buildPaper(readCode('TL1-5M9R-I-3-16'))
  expect(old.questions).toHaveLength(18)
  expect(old.questions[0].data).toEqual([
    'Sorted input: 11 18 28 30 31 40 43 51 53 55 63 75 76 80',
  ])
  expect(old.questions[0].prompt).toContain('Find 83')
})
it('selects the new topics at each level and rejects a missing or extra entry', () => {
  for (const level of [0, 1, 2, 3]) {
    const { questions } = buildPaper({
      mask: heapMask,
      count: 50,
      level,
      seed: 7,
    })
    expect(new Set(questions.slice(0, 5).map((q) => q.title)).size).toBe(5)
    for (const q of questions) {
      expect(q.frames?.length).toBeGreaterThan(1)
      for (const f of q.fields) {
        const items = f.example.split(' ')
        expect(f.check('[' + items.join(', ') + ']')).toBe(true)
        expect(f.check(items.slice(1).join(' '))).toBe(false)
        expect(f.check(f.example + ' 0')).toBe(false)
      }
    }
  }
})
