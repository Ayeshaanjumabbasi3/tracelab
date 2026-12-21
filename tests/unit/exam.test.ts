import { it, expect } from 'vitest'
import {
  examCode,
  generatedPaper,
  report,
  retryMissed,
  startExam,
  updateExam,
  clock,
} from '../../src/engine/exam'
import { makePaper } from '../../src/engine/paper'
import { parseGraph } from '../../src/engine/graph'
import { initialRules } from '../../src/engine/traverse'
import { difficulties } from '../../src/engine/practice'

const sample = makePaper(parseGraph('edges', 'A B,A C,B D,C D', '', true), {
  ...initialRules,
  target: 'D',
})
it('accepts another shortest path and another valid topological order', () => {
  const { questions: q } = sample
  expect(q[2].fields[1].check('A C D')).toBe(true)
  expect(q[2].fields[1].check('A D')).toBe(false)
  expect(q[5].fields[1].check('A B C D')).toBe(true)
  expect(q[5].fields[1].check('A D C B')).toBe(false)
  expect(q[1].fields.map((f) => f.example)).toEqual([
    'B C',
    'A',
    'C D',
    'A B',
    'D',
    'A',
  ])
})
it('grades a disconnected target and cycles outside the starting component', () => {
  const p = makePaper(parseGraph('edges', 'X Y,Y X', 'A', true), {
    ...initialRules,
    target: 'X',
  })
  expect(p.questions[2].fields.every((f) => f.check('-'))).toBe(true)
  expect(p.questions[5].fields[1].check('Y X Y')).toBe(true)
  expect(p.questions[0].fields[0].check('A')).toBe(true)
})
it('supports a single isolated vertex and listed neighbour priority', () => {
  const isolated = makePaper(parseGraph('edges', '', 'A', false), {
    ...initialRules,
    target: 'A',
  })
  expect(
    isolated.questions.every((q) => q.fields.every((f) => f.check(f.example))),
  ).toBe(true)
  const listed = makePaper(parseGraph('list', 'A: C B\nC: D', '', false), {
    ...initialRules,
    target: 'D',
    order: 'listed',
  })
  expect(listed.questions[0].fields[0].check('ACBD')).toBe(true)
})
it('gives credit per field, retires correct sections and keeps original scores', () => {
  let a = startExam(sample, 'Test', 0, 0)
  a = updateExam(a, { type: 'answer', column: 0, value: 'ABCD' }, 1)
  a = updateExam(a, { type: 'answer', column: 1, value: 'ABDC' }, 2)
  a = updateExam(a, { type: 'go', index: 1 }, 3)
  a = updateExam(a, { type: 'answer', column: 0, value: 'B C' }, 4)
  a = updateExam(a, { type: 'submit' }, 5)
  expect(report(a).score).toBe(3)
  expect(retryMissed(a, 20).paper.questions).toHaveLength(5)
  expect(updateExam(a, { type: 'answer', column: 0, value: 'wrong' }, 6)).toBe(
    a,
  )
})
it('rejects late writes even before the next delayed timer tick', () => {
  const a = startExam(sample, 'Test', 5, 100)
  const finished = updateExam(
    a,
    { type: 'answer', column: 0, value: 'ABCD' },
    300100,
  )
  expect(finished.ended).toBe(300100)
  expect(finished.answers[0][0]).toBe('')
  expect(clock(59999)).toBe('1:00')
  expect(clock(-1)).toBe('0:00')
})
it('checks all worked answers across 150 replayable exams', () => {
  for (const level of difficulties)
    for (let i = 0; i < 50; i++) {
      const code = examCode(level, i)
      const p = generatedPaper(code)
      expect(generatedPaper(code).graph.edges).toEqual(p.graph.edges)
      for (const q of p.questions)
        for (const f of q.fields) {
          expect(f.check(f.example)).toBe(true)
          expect(f.check('')).toBe(false)
        }
    }
  expect(() => generatedPaper('EX-E-9999999999')).toThrow()
})
