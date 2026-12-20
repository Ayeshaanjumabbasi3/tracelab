import { it, expect } from 'vitest'
import {
  changeBook,
  encodeBook,
  decodeBook,
  type Notebook,
} from '../../src/engine/notebook'
import { generatedPaper, startExam, retryMissed } from '../../src/engine/exam'

const exam = startExam(generatedPaper('EX-M-42'), 'EX-M-42', 5, 100)
it('restores answer cells, page, flags, deadline and grading functions', () => {
  let book: Notebook = { history: [], attempt: exam }
  book = changeBook(book, { type: 'go', index: 2 }, 101)
  book = changeBook(book, { type: 'flag' }, 102)
  book = changeBook(
    book,
    {
      type: 'answer',
      column: 0,
      value: exam.paper.questions[2].fields[0].example,
    },
    103,
  )
  const saved = encodeBook(book)
  expect(saved).not.toContain('"example"')
  const active = decodeBook(saved, 200)
  expect(active.attempt?.flags[2]).toBe(true)
  expect(active.attempt?.index).toBe(2)
  expect(active.attempt?.answers).toEqual(book.attempt?.answers)
  expect(active.attempt?.deadline).toBe(300100)
  const done = decodeBook(saved, 300300)
  expect(done.attempt?.ended).toBe(300100)
  expect(done.history[0].marks[2].correct).toBe(1)
  expect(decodeBook(encodeBook(done), 400000).history).toHaveLength(1)
})
it('never double-counts submissions and restores a partial retry', () => {
  const done = changeBook(
    {
      history: [],
      attempt: {
        ...exam,
        answers: [
          exam.paper.questions[0].fields.map((f) => f.example),
          ...exam.answers.slice(1),
        ],
      },
    },
    { type: 'submit' },
    110,
  )
  expect(changeBook(done, { type: 'submit' }, 300)).toEqual(done)
  const retry = retryMissed(done.attempt!, 200)
  const resumed = decodeBook(encodeBook({ ...done, attempt: retry }), 300)
  expect(resumed.attempt?.paper.questions).toHaveLength(5)
  expect(resumed.attempt?.deadline).toBeNull()
})
it('rejects damaged saves and bounds score history', () => {
  const broken = encodeBook({ history: [], attempt: { ...exam, index: 80 } })
  expect(() => decodeBook(broken, 10)).toThrow()
  expect(() => decodeBook('{"version":1,"history":[null]}', 1)).toThrow()
  let book: Notebook = { history: [] }
  for (let i = 0; i < 30; i++)
    book = changeBook({ ...book, attempt: exam }, { type: 'submit' }, 101 + i)
  expect(book.history).toHaveLength(20)
  expect(book.history[0].ended).toBe(111)
  expect(
    decodeBook(encodeBook({ history: book.history }), 200).attempt,
  ).toBeUndefined()
})
