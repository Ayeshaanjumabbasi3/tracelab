import { it, expect } from 'vitest'
import {
  assignment,
  parseShared,
  decodePaper,
  selectTopics,
  maxBytes,
} from '../../src/engine/exchange'
import { parseGraph } from '../../src/engine/graph'
import { makePaper } from '../../src/engine/paper'
import { initialRules } from '../../src/engine/traverse'
import { generatedPaper } from '../../src/engine/exam'

it('preserves listed neighbours, edge order, isolated nodes, sections and time without solutions', () => {
  const g = parseGraph('list', 'A: B C\nB: C A\nC: B A', 'Z', false)
  const p = makePaper(g, { ...initialRules, order: 'listed', target: 'Z' })
  const input = assignment(selectTopics(p, ['Cycle check', 'Visit orders']), 10)
  const json = JSON.stringify(input)
  expect(json).not.toMatch(/answers|flags|example|score|check":/)
  const { paper, minutes } = parseShared(json)
  expect(minutes).toBe(10)
  expect(paper.graph).toEqual(g)
  expect(paper.questions.map((q) => q.title)).toEqual([
    'Cycle check',
    'Visit orders',
  ])
  expect(paper.questions[1].fields[0].check('ABC')).toBe(true)
})
it('rejects unsupported or contradictory paper metadata', () => {
  const p = assignment(generatedPaper('EX-H-12'), 20)
  for (const patch of [
    { vertices: [] },
    { edges: [['A', 'B']] },
    { neighbours: [] },
    { sections: [] },
    { order: 'any' },
    { start: 'BAD!' },
    { target: 'XYZ' },
    { minutes: -1 },
    { format: 'future' },
    { sections: ['Cycle check', 'Cycle check'] },
  ]) {
    expect(() => decodePaper({ ...p, ...patch })).toThrow()
  }
  expect(() => parseShared(' '.repeat(maxBytes + 1))).toThrow()
})
