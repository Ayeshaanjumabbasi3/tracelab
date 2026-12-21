import { it, expect } from 'vitest'
import { huffman, schedule, change } from '../../src/generator/greedy'
import { matchProblem, methods, prefix } from '../../src/generator/matching'
import { customQuestion } from '../../src/generator/custom'
import {
  adaptive,
  submission,
  totals,
  plan,
  parseBook,
} from '../../src/generator/study'
import { readCode, buildPaper, allMask } from '../../src/generator/build'
import { Random } from '../../src/generator/model'
it('checks merge cost, prefix-free codewords and tie rules', () => {
  const { bits, total } = huffman([5, 9, 12, 13, 16, 45])
  expect(total).toBe(224)
  for (const [a, x] of bits)
    for (const [b, y] of bits) if (a !== b) expect(y.startsWith(x)).toBe(false)
  expect([...huffman([1, 1, 1, 1]).bits.values()]).toEqual([
    '00',
    '01',
    '10',
    '11',
  ])
})
it('detects nonoptimal greedy change and respects deadlines', () => {
  expect(change([4, 3, 1], 6)).toEqual({ greedy: [4, 1, 1], optimal: [3, 3] })
  expect(
    schedule([
      { id: 'A', profit: 4, deadline: 2 },
      { id: 'B', profit: 2, deadline: 1 },
      { id: 'C', profit: 3, deadline: 1 },
    ]),
  ).toMatchObject({ slots: ['C', 'A'], profit: 7 })
})
it('agrees with exhaustive matching on overlapping and absent patterns', () => {
  expect(prefix('ABABACA')).toEqual([0, 0, 1, 2, 3, 0, 1])
  const random = new Random(82)
  for (let i = 0; i < 100; i++) {
    const text = Array.from({ length: 14 }, () =>
      random.int(0, 1) ? 'A' : 'B',
    ).join('')
    const p = i % 2 ? 'ABA' : 'AAA'
    const expected =
      [...text]
        .flatMap((_, j) => (text.startsWith(p, j) ? [j] : []))
        .join(' ') || '-'
    for (const name of methods)
      expect(matchProblem(name, text, p).fields.at(-1)?.example).toBe(expected)
  }
  const collision = matchProblem('Rabin-Karp', 'AA BD'.replace(' ', ''), 'AA')
  expect(collision.fields[1].example).toBe('2')
  expect(collision.fields[2].example).toBe('0')
})
it('rejects invalid networks and accepts alternative shortest paths and zero cycles', () => {
  expect(() => customQuestion('Dijkstra', 'A B -1', 'A', 'B')).toThrow(
    /negative/,
  )
  expect(() => customQuestion('Prim', 'A B 1,C D 2', 'A', '')).toThrow(
    /Disconnected/,
  )
  expect(() =>
    customQuestion('Bellman-Ford', 'A B 1,B C -3,C B 2', 'A', 'B'),
  ).toThrow(/negative cycle/)
  const q = customQuestion('Dijkstra', 'B C 0, A B 1, A C 1,C D 1', 'A', 'D')
  expect(q.fields[1].check('ACD')).toBe(true)
  expect(q.fields[1].check('ABCD')).toBe(true)
  expect(q.fields[1].check('AD')).toBe(false)
})
it('supports every topic at once and the new eight-topic paper', () => {
  expect(readCode('TL1-ZIK0ZJ-V-3-1').mask).toBe(allMask)
  expect(
    new Set(
      buildPaper(readCode('TL1-ZDK8AO-8-3-8')).questions.map((q) => q.title),
    ).size,
  ).toBe(8)
  expect(
    buildPaper(plan('Please give me 2 hard questions on KMP and Huffman', 8))
      .questions.map((q) => q.title)
      .sort(),
  ).toEqual(['Huffman coding', 'KMP'])
  expect(() => plan('100 questions on KMP', 1)).toThrow()
})
it('validates saved data and regrades submitted answers without trusting scores', () => {
  const paper = 'TL1-ZDK8AO-8-3-8'
  const answers = buildPaper(readCode(paper)).questions.map((q) =>
    q.fields.map((f) => f.example),
  )
  const data = { paper, answers, name: 'Zara', earned: 999 }
  const good = submission(JSON.stringify(data), paper)
  expect(totals(good.scores).percent).toBe(100)
  answers[0].fill('')
  const { scores } = submission(JSON.stringify(data), paper)
  expect(scores[0].earned).toBe(0)
  expect(adaptive([{ paper, scores, time: 1 }], 9).level).toBe(0)
  expect(() => submission(JSON.stringify(data), 'TL1-1-1-0-1')).toThrow()
  expect(() =>
    parseBook(
      JSON.stringify({ history: [], draft: { paper, answers: [], end: 1 } }),
    ),
  ).toThrow()
})
