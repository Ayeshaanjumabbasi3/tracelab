import { catalogue, code, readCode, buildPaper, type Spec } from './build'
import type { Worksheet } from './model'

export type Summary = { title: string; earned: number; max: number }
export type Attempt = { paper: string; time: number; scores: Summary[] }
export type Draft = { paper: string; answers: string[][]; end: number }
export type Book = { history: Attempt[]; draft?: Draft }
export const guest = 'Guest'
export const validName = (name: string) =>
  /^[A-Za-z][A-Za-z0-9 _-]{0,29}$/.test(name) && name.trim() === name
export function score(sheet: Worksheet, answers: string[][]) {
  return sheet.questions.map((q, i) => ({
    title: q.title,
    earned: q.fields.filter((f, j) => f.check(answers[i][j])).length,
    max: q.fields.length,
  }))
}
export function topics(history: Attempt[]) {
  const results = new Map<string, Summary>()
  for (const { scores } of history.slice(-10)) {
    for (const { title, earned, max } of scores) {
      const row = results.get(title) ?? { title, earned: 0, max: 0 }
      row.earned += earned
      row.max += max
      results.set(title, row)
    }
  }
  return [...results.values()].sort(
    (a, b) => a.earned * b.max - b.earned * a.max,
  )
}
export function adaptive(history: Attempt[], seed: number): Spec {
  const [weak] = topics(history)
  if (!weak)
    throw new Error('Complete a paper before requesting a practice set.')
  const ratio = weak.earned / weak.max
  const mask = 2 ** catalogue.findIndex(([, name]) => name === weak.title)
  let level = 1
  if (ratio < 0.5) level = 0
  if (ratio >= 0.8) level = 2
  return { mask, level, count: 3, seed }
}
export function validateDraft(data: Draft) {
  const spec = readCode(data.paper)
  const sheet = buildPaper(spec)
  if (
    !Number.isSafeInteger(data.end) ||
    data.end < 0 ||
    !Array.isArray(data.answers) ||
    data.answers.length !== spec.count
  )
    throw new Error('Invalid paper data.')
  sheet.questions.forEach((q, i) => {
    const a = data.answers[i]
    if (
      !Array.isArray(a) ||
      a.length !== q.fields.length ||
      a.some((v) => typeof v !== 'string' || v.length > 600)
    )
      throw new Error('Invalid answer format.')
  })
  return { spec, sheet }
}
export function parseBook(raw: string): Book {
  const b: Book = JSON.parse(raw)
  if (!Array.isArray(b.history) || b.history.length > 50)
    throw new Error('Invalid study history.')
  if (b.draft) validateDraft(b.draft)
  for (const record of b.history) {
    const spec = readCode(record.paper)
    if (
      !Number.isSafeInteger(record.time) ||
      !Array.isArray(record.scores) ||
      record.scores.length !== spec.count
    )
      throw new Error('Invalid entry.')
    for (const v of record.scores)
      if (
        !catalogue.some(([, name]) => name === v.title) ||
        !Number.isInteger(v.earned) ||
        !Number.isInteger(v.max) ||
        v.earned < 0 ||
        v.max < 1 ||
        v.earned > v.max
      )
        throw new Error('Invalid mark.')
  }
  return b
}
export function submission(raw: string, expected: string) {
  const data = JSON.parse(raw)
  if (!validName(String(data?.name ?? '')) || typeof data?.name !== 'string')
    throw new Error('Missing student name.')
  const { spec, sheet } = validateDraft({ ...data, end: 0 })
  if (code(spec) !== code(readCode(expected)))
    throw new Error('This submission belongs to another paper.')
  return { name: String(data.name), scores: score(sheet, data.answers) }
}
export function totals(scores: Summary[]) {
  const earned = scores.reduce((s, v) => s + v.earned, 0)
  const max = scores.reduce((s, v) => s + v.max, 0)
  return { earned, max, percent: max ? Math.round((100 * earned) / max) : 0 }
}
export function download(
  name: string,
  content: string,
  type = 'application/json',
) {
  const link = document.createElement('a')
  const url = URL.createObjectURL(new Blob([content], { type }))
  link.href = url
  link.download = name
  link.click()
  globalThis.setTimeout(() => URL.revokeObjectURL(url), 10000)
}
export function plan(input: string, seed: number): Spec {
  const text = input.toLowerCase().replaceAll('-', ' ')
  const words = new Set(text.split(/[^a-z0-9/]+/))
  const alias: Record<string, string[]> = {
    'Longest common subsequence': ['lcs'],
    'Matrix chain': ['mcm'],
    'Huffman coding': ['huffman'],
    'Job sequencing': ['jobs'],
    'Finite automata': ['dfa'],
    'Fractional knapsack': ['fractional'],
    '0/1 knapsack': ['0/1'],
    'Naive matching': ['naive'],
    'Rabin-Karp': ['rabin'],
    'Binary search': ['binary'],
  }
  const ids = catalogue.flatMap(([group, title], i) => {
    const name = title.toLowerCase().replaceAll('-', ' ')
    const match =
      text.includes(name) ||
      (group !== 'Search & hashing' &&
        words.has(group.split(' ')[0].toLowerCase())) ||
      (group === 'Search & hashing' &&
        words.has('hashing') &&
        title !== 'Binary search') ||
      (name.endsWith(' sort') && words.has(name.split(' ')[0])) ||
      alias[title]?.some((a) => words.has(a))
    return match ? [i] : []
  })
  if (!ids.length)
    throw new Error(
      'Mention an algorithm or group such as KMP, Dijkstra, greedy or sorting.',
    )
  const n = text.match(/\b(\d+)\s*(questions?|problems?|exercises?|qs?)\b/)
  const count = n ? Number(n[1]) : ids.length
  if (count < 1 || count > 50) throw new Error('Choose 1 to 50 questions.')
  const level = ['easy', 'medium', 'hard'].findIndex((s) => words.has(s))
  return {
    count,
    level: level < 0 ? 3 : level,
    mask: ids.reduce((mask, i) => mask + 2 ** i, 0),
    seed,
  }
}
