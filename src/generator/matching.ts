import { field, type Problem, type Random } from './model'
export const methods = [
  'KMP',
  'Rabin-Karp',
  'Naive matching',
  'Finite automata',
] as const
type Method = (typeof methods)[number]
function fallback(pattern: string, lps: number[], j: number, c: string) {
  while (j && pattern[j] !== c) j = lps[j - 1]
  return j + Number(pattern[j] === c)
}
export function prefix(pattern: string) {
  const lps = [0]
  for (let i = 1; i < pattern.length; i++)
    lps.push(fallback(pattern, lps, lps[i - 1], pattern[i]))
  return lps
}
function scan(text: string, pattern: string, automaton: boolean) {
  const lps = prefix(pattern)
  const symbols = [...new Set(text + pattern)].sort((x, y) =>
    x.localeCompare(y, 'en'),
  )
  const table = Array.from({ length: pattern.length + 1 }, (_, i) =>
    symbols.map((c) => fallback(pattern, lps, i, c)),
  )
  let state = 0
  const matches: number[] = [],
    states: number[] = []
  for (let i = 0; i < text.length; i++) {
    state = automaton
      ? table[state][symbols.indexOf(text[i])]
      : fallback(pattern, lps, state, text[i])
    states.push(state)
    if (state === pattern.length) matches.push(i + 1 - state)
  }
  const steps = automaton
    ? [
        'Columns ' + symbols.join(' '),
        ...table.map((row, i) => 'State ' + i + ' / ' + row.join(' ')),
      ]
    : ['Longest proper prefix lengths: ' + lps.join(' ')]
  steps.push('States after reading each character: ' + states.join(' '))
  const question = automaton
    ? field(
        'State sequence',
        states.join(' '),
        'Keep the longest prefix that is a suffix of the text read so far.',
      )
    : field(
        'LPS array',
        lps.join(' '),
        'On mismatch, fall back to the previous border length until the next character fits.',
      )
  return { matches, steps, question }
}
function naive(text: string, p: string) {
  const matches: number[] = [],
    steps: string[] = []
  let count = 0
  for (let i = 0; i <= text.length - p.length; i++) {
    let j = 0
    while (j < p.length) {
      count++
      if (text[i + j] !== p[j]) break
      j++
    }
    if (j === p.length) matches.push(i)
    steps.push(
      'Start ' + i + ' / ' + j + ' matched / ' + count + ' comparisons so far',
    )
  }
  return {
    matches,
    steps,
    question: field(
      'Total character comparisons',
      count,
      'Include the failed comparison at a mismatch. Move one position after every attempt.',
    ),
  }
}
const digit = (c: string) => c.codePointAt(0)! - 64
function rolling(text: string, p: string) {
  const mod = 13
  const hash = (word: string) =>
    [...word].reduce((h, c) => (10 * h + digit(c)) % mod, 0)
  const goal = hash(p)
  let h = hash(text.slice(0, p.length)),
    hits = 0
  const matches: number[] = [],
    steps: string[] = []
  const factor = 10 ** (p.length - 1) % mod
  for (let i = 0; i <= text.length - p.length; i++) {
    const word = text.slice(i, i + p.length)
    if (h === goal) {
      hits++
      if (word === p) matches.push(i)
    }
    const status = word === p ? ' match' : ' different text'
    steps.push(
      'Start ' + i + ' / ' + word + ' / hash ' + h + (h === goal ? status : ''),
    )
    if (i + p.length < text.length)
      h =
        ((((h - digit(text[i]) * factor) * 10 + digit(text[i + p.length])) %
          mod) +
          mod) %
        mod
  }
  return {
    matches,
    steps,
    question: field(
      'Candidate windows',
      hits,
      'Count all equal remainders, including windows that fail the character check.',
    ),
    goal,
  }
}
const instructions: Record<Method, string> = {
  KMP: 'Give the proper prefix-suffix table for the pattern.',
  'Finite automata':
    'Start at state 0. Record one state per character after reading it, including accepting states. Omit the initial 0.',
  'Naive matching':
    'Check every full alignment left to right, stopping at its first mismatch.',
  'Rabin-Karp':
    'Use A=1, B=2, C=3, D=4 in base 10 modulo 13. Count every window with the pattern hash, then verify each candidate.',
}
export function matchProblem(title: Method, text: string, p: string): Problem {
  if (
    !/^[A-D]{1,8}$/.test(p) ||
    !/^[A-D]{1,30}$/.test(text) ||
    text.length < p.length
  )
    throw new Error(
      'Use A to D, a pattern of 1–8 letters and a text at least as long, up to 30 letters.',
    )
  function run() {
    if (title === 'Naive matching') return naive(text, p)
    if (title === 'Rabin-Karp') return rolling(text, p)
    return scan(text, p, title === 'Finite automata')
  }
  const result = run()
  const fields = [result.question]
  if ('goal' in result && typeof result.goal === 'number')
    fields.unshift(
      field(
        'Pattern hash',
        result.goal,
        'Multiply the previous remainder by 10, add the digit and reduce modulo 13.',
      ),
    )
  const starts = result.matches.join(' ') || '-'
  fields.push(
    field(
      'Match starts',
      starts,
      'Subtract the pattern length minus one from each matching end index.',
    ),
  )
  return {
    title,
    prompt:
      instructions[title] +
      ' List all zero-based match starts, including overlaps. Enter - if absent.',
    data: ['Text: ' + text, 'Pattern: ' + p],
    fields,
    steps: [...result.steps, 'Match starts: ' + starts],
  }
}
export function matching(r: Random, t: number, name: Method) {
  const word = (k: number) =>
    Array.from({ length: k }, () => 'ABCD'[r.int(0, 3)]).join('')
  const p = word(3 + t) + word(t)
  const segment = r.int(0, 4) ? p : word(p.length)
  const text = word(4 + t) + segment + word(4 + t) + (t === 2 ? p : '')
  return matchProblem(name, text, p)
}
