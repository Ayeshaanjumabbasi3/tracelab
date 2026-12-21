import { examCode, generatedPaper, report, type Attempt } from './exam'
import { topics, selectTopics, type Topic } from './exchange'
import { type Level } from './practice'

export type Mark = {
  title: Topic
  correct: number
  total: number
  blank: number
}
export type Round = { ended: number; duration: number; marks: Mark[] }
export const limit = 20

export function recordRound(a: Attempt): Round {
  if (a.ended === null) throw new Error('Submit before recording a result.')
  const marks = report(a).sections.map(({ score, total }, i) => ({
    title: a.paper.questions[i].title as Topic,
    correct: score,
    total,
    blank: a.answers[i].filter((v) => !v.trim()).length,
  }))
  return { ended: a.ended, duration: a.ended - a.started, marks }
}
export function sum(marks: Mark[]) {
  const total = marks.reduce((n, m) => n + m.total, 0)
  const correct = marks.reduce((n, m) => n + m.correct, 0)
  const blank = marks.reduce((n, m) => n + m.blank, 0)
  return {
    total,
    correct,
    blank,
    percent: total ? Math.round((100 * correct) / total) : 0,
  }
}

export function recommendations(history: Round[]) {
  const all = history.flatMap((r) => r.marks)
  const skills = topics.map((title) => {
    const recent = all.filter((s) => s.title === title).slice(-3)
    const stats = sum(recent)
    const attempted = stats.total - stats.blank
    const accuracy = attempted ? stats.correct / attempted : 0
    const seen = attempted > 0
    return {
      title,
      ...stats,
      seen,
      rounds: recent.length,
      accuracy,
      wrong: attempted - stats.correct,
    }
  })
  // Prioritise observed errors. Unanswered fields affect scores, but are not evidence of a misconception.
  const mistakes = skills
    .filter((s) => s.wrong > 0)
    .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong)
  const next =
    mistakes[0] ??
    skills.find((s) => !s.seen) ??
    skills.find((s) => s.blank > 0) ??
    skills[0]
  return { skills, next }
}

export const coaching: Record<Topic, readonly [string, string]> = {
  'Visit orders': [
    'Mark BFS nodes when you enqueue them. In DFS, finish one branch before trying the next neighbour.',
    'BFS mein queue mein daaltay hi node mark karein. DFS mein pehle aik branch mukammal karein.',
  ],
  'Queue & stack': [
    'Write the front of the queue on the left. For DFS, remove every finished call before taking your snapshot.',
    'Queue ka front baayein likhein. DFS mein jo calls poori ho chuki hain unhein stack se nikaal dein.',
  ],
  'Shortest route': [
    'Count edges, then follow BFS parents back from the target. Reverse that list to write the route.',
    'Edges ginein. Target se BFS parents ke zariye wapas jaa kar list ulat dein.',
  ],
  'DFS timestamps': [
    'Use one clock for the whole forest. Tick once when entering and once when leaving a vertex.',
    'Pooray forest ke liye aik clock rakhein. Har entry aur exit par aik bar barhayein.',
  ],
  'DFS forest': [
    'Mark tree edges as you discover vertices. Use the entry and exit intervals to classify the remaining edges.',
    'Nayi vertex milte hi tree edge mark karein. Baqi edges ke liye entry aur exit ka waqt dekhein.',
  ],
  'Cycle check': [
    'A back edge closes a cycle. In a directed acyclic graph, reverse DFS finish order for one topological order.',
    'Back edge se cycle banti hai. Agar directed graph mein cycle na ho to DFS finish order ulat dein.',
  ],
}
export function freshDrill(title: Topic, level: Level, seed: number) {
  const code = examCode(level, seed)
  const paper = selectTopics(generatedPaper(code), [title])
  return { paper, code }
}
