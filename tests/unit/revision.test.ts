import { it, expect } from 'vitest'
import {
  recommendations,
  freshDrill,
  recordRound,
  type Round,
} from '../../src/engine/revision'
import { startExam, updateExam } from '../../src/engine/exam'
import { topics } from '../../src/engine/exchange'

it('separates skipped topics from observed mistakes and weights actual fields', () => {
  const round: Round = {
    ended: 1,
    duration: 1,
    marks: [
      { title: 'Visit orders', correct: 0, total: 2, blank: 2 },
      { title: 'DFS timestamps', correct: 6, total: 12, blank: 4 },
      { title: 'Queue & stack', correct: 2, total: 6, blank: 1 },
    ],
  }
  const { next } = recommendations([round])
  expect(next.title).toBe('Queue & stack')
  expect(next.wrong).toBe(3)
  expect(next.percent).toBe(33)
  expect(next.accuracy).toBe(0.4)
})
it('lets a corrected topic graduate after three more attempts', () => {
  const { paper, code } = freshDrill('Visit orders', 'Hard', 5)
  const a = startExam(paper, code, 0, 0)
  expect(() => recordRound(a)).toThrow()
  const missed = recordRound(
    updateExam({ ...a, answers: [['Z', '']] }, { type: 'submit' }, 10),
  )
  const ok = recordRound(
    updateExam(
      { ...a, answers: [paper.questions[0].fields.map((f) => f.example)] },
      { type: 'submit' },
      12,
    ),
  )
  expect(recommendations([missed, ok, ok]).next.title).toBe('Visit orders')
  expect(recommendations([missed, ok, ok, ok]).next.title).toBe('Queue & stack')
})
it('turns every topic into a reproducible single-section drill', () => {
  for (const title of topics) {
    const { paper } = freshDrill(title, 'Medium', 42)
    expect(paper.questions.map((q) => q.title)).toEqual([title])
    expect(paper.questions[0].fields.every((f) => f.check(f.example))).toBe(
      true,
    )
  }
})
