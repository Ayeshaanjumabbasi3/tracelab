import { it, expect } from 'vitest'
import { parseGraph } from '../../src/engine/graph'
import { evaluate, type Task } from '../../src/engine/questions'
import { initialRules } from '../../src/engine/traverse'
const g = parseGraph('edges', 'A B,A C,B D,C D,D E', 'F', true)
function grade(
  task: Task,
  answer: string,
  vertex = 'D',
  step = 1,
  dfs = false,
) {
  return evaluate(
    g,
    { ...initialRules, algorithm: dfs ? 'DFS' : 'BFS' },
    { task, vertex, step },
    answer,
  ).correct
}
it('accepts all shortest paths but requires real edges in the right direction', () => {
  expect(grade('path', 'A B D')).toBe(true)
  expect(grade('path', 'ACD')).toBe(true)
  expect(grade('path', 'AED')).toBe(false)
  expect(grade('distance', '2')).toBe(true)
  expect(grade('distance', '-', 'F')).toBe(true)
  expect(grade('path', '-', 'F')).toBe(true)
  expect(grade('path', 'A', 'A')).toBe(true)
})
it('checks level membership independently of ordering and parent by traversal order', () => {
  expect(grade('level', 'CB')).toBe(true)
  expect(grade('level', 'CC')).toBe(false)
  expect(grade('parent', 'B')).toBe(true)
  expect(grade('parent', 'C')).toBe(false)
})
it('checks queue snapshots, active DFS calls and finishing times', () => {
  expect(grade('frontier', 'BC')).toBe(true)
  expect(grade('frontier', 'AB', 'D', 2, true)).toBe(true)
  expect(grade('finish', 'EDBCA', 'D', 0, true)).toBe(true)
})
