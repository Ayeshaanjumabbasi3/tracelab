import { updateExam, type Attempt, type Change } from './exam'
import {
  assignment,
  decodePaper,
  record,
  requireValid,
  topics,
} from './exchange'
import { limit, recordRound, type Round } from './revision'

export type Notebook = { attempt?: Attempt; history: Round[] }
export const storageKey = 'tracelab.study.v1'
export function changeBook(
  book: Notebook,
  event: Change,
  now: number,
): Notebook {
  const old = book.attempt
  if (!old || old.ended !== null) return book
  const attempt = updateExam(old, event, now)
  if (attempt.ended === null) return { ...book, attempt }
  return {
    attempt,
    history: [...book.history, recordRound(attempt)].slice(-limit),
  }
}

export function encodeBook(book: Notebook) {
  const a = book.attempt
  if (!a) return JSON.stringify({ version: 1, history: book.history })
  const { paper, deadline, ...state } = a
  const minutes = deadline === null ? 0 : (deadline - a.started) / 60000
  return JSON.stringify({
    version: 1,
    history: book.history,
    active: { ...state, sheet: assignment(paper, minutes) },
  })
}
function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}
function validRound(r: unknown): r is Round {
  if (
    !record(r) ||
    !count(r.duration) ||
    !count(r.ended) ||
    !Array.isArray(r.marks)
  )
    return false
  return (
    r.marks.length > 0 &&
    r.marks.length <= topics.length &&
    r.marks.every(validMark)
  )
}
function validMark(m: unknown) {
  if (!record(m) || !topics.some((t) => t === m.title)) return false
  const { correct, blank, total } = m
  return (
    count(correct) &&
    count(blank) &&
    count(total) &&
    total > 0 &&
    total <= 60 &&
    blank + correct <= total
  )
}
function restoreFields(data: Record<string, unknown>, paper: Attempt['paper']) {
  const { answers, flags, index } = data
  const n = paper.questions.length
  requireValid(count(index) && index < n)
  requireValid(
    Array.isArray(flags) &&
      flags.length === n &&
      flags.every((v) => typeof v === 'boolean'),
  )
  requireValid(Array.isArray(answers) && answers.length === n)
  for (const [i, q] of paper.questions.entries()) {
    const cells: unknown = answers[i]
    requireValid(
      Array.isArray(cells) &&
        cells.length === q.fields.length &&
        cells.every((v) => typeof v === 'string' && v.length <= 1100),
    )
  }
  return { answers, flags, index }
}
function restoreAttempt(item: unknown): Attempt {
  requireValid(record(item))
  const { sheet, title, started, now, ended } = item
  const { paper, minutes } = decodePaper(sheet)
  requireValid(typeof title === 'string' && title.length <= 64)
  requireValid(count(started) && count(now) && now >= started)
  requireValid(ended === null || ended === now)
  const deadline = minutes ? started + minutes * 60000 : null
  requireValid(deadline === null || now <= deadline)
  return {
    paper,
    title,
    started,
    now,
    ended,
    deadline,
    ...restoreFields(item, paper),
  }
}
export function decodeBook(text: string, now: number): Notebook {
  requireValid(text.length < 512 * 1024)
  const data: unknown = JSON.parse(text)
  requireValid(record(data) && data.version === 1)
  const history = data.history
  requireValid(
    Array.isArray(history) &&
      history.length <= limit &&
      history.every(validRound),
  )
  if (data.active === undefined) return { history }
  return changeBook(
    { history, attempt: restoreAttempt(data.active) },
    { type: 'tick' },
    now,
  )
}
