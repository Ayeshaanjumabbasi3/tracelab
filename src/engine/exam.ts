import { makePaper, type Paper } from './paper'
import { difficulties, generate, type Level } from './practice'
import { parseGraph } from './graph'

// Exam codes are distinct from practice codes. They encode no responses.
export function examCode(level: Level, seed: number) {
  return ['EX', level[0], seed].join('-')
}
export function generatedPaper(code: string) {
  const match = /^EX-([EMH])-(\d{1,10})$/.exec(code.trim().toUpperCase())
  const level = difficulties.find((d) => d[0] === match?.[1])
  if (!level || !match || +match[2] > 4294967295)
    throw new Error('Use an exam code like EX-M-42.')
  const seed = +match[2]
  const { graph, rules } = generate({
    algorithm: 'BFS',
    topic: 'Queue order',
    level,
    seed,
  })
  // Orient the base edges by generation order, optionally add a return edge.
  const rank = new Map(graph.labels.map((n, i) => [n, i]))
  const edges = graph.edges.map(([a, b]) =>
    rank.get(a)! < rank.get(b)! ? [a, b] : [b, a],
  )
  if (level !== 'Easy' && seed % 2)
    edges.push([graph.labels[3], graph.labels[0]])
  const draft = parseGraph(
    'edges',
    edges.map((e) => e.join(' ')).join(','),
    graph.labels.join(' '),
    level !== 'Easy',
  )
  return makePaper(draft, { ...rules, order: seed % 3 ? 'asc' : 'desc' })
}

export type Attempt = {
  paper: Paper
  title: string
  answers: string[][]
  flags: boolean[]
  index: number
  started: number
  deadline: number | null
  ended: number | null
  now: number
}
export function startExam(
  paper: Paper,
  title: string,
  minutes: number,
  now: number,
): Attempt {
  return {
    paper,
    title,
    answers: paper.questions.map((q) => q.fields.map(() => '')),
    flags: paper.questions.map(() => false),
    index: 0,
    started: now,
    deadline: minutes ? now + minutes * 60000 : null,
    ended: null,
    now,
  }
}
export type Change =
  | { type: 'tick' | 'submit' | 'flag' }
  | { type: 'answer'; column: number; value: string }
  | { type: 'go'; index: number }

export function updateExam(a: Attempt, change: Change, time: number): Attempt {
  if (a.ended !== null) return a
  const now = Math.max(a.now, time)
  if (a.deadline !== null && now >= a.deadline)
    return { ...a, now: a.deadline, ended: a.deadline }
  if (change.type === 'submit') return { ...a, now, ended: now }
  if (change.type === 'go') return { ...a, now, index: change.index }
  if (change.type === 'flag')
    return { ...a, now, flags: a.flags.map((v, i) => (i === a.index ? !v : v)) }
  if (change.type === 'answer') {
    const answers = a.answers.slice()
    answers[a.index] = answers[a.index].slice()
    answers[a.index][change.column] = change.value
    return { ...a, now, answers }
  }
  return { ...a, now }
}
export function report(a: Attempt) {
  const sections = a.paper.questions.map((q, i) => {
    const marks = q.fields.map((field, j) => field.check(a.answers[i][j]))
    return { marks, score: marks.filter(Boolean).length, total: marks.length }
  })
  return {
    sections,
    score: sections.reduce((sum, s) => sum + s.score, 0),
    total: sections.reduce((sum, s) => sum + s.total, 0),
  }
}
export function retryMissed(a: Attempt, now: number) {
  const { sections } = report(a)
  const questions = a.paper.questions.filter(
    (_, i) => sections[i].score < sections[i].total,
  )
  return startExam({ ...a.paper, questions }, a.title, 0, now)
}
export function clock(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000))
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
