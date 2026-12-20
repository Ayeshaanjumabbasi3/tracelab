import type { Exercise } from './exercises'

export type Format = 'edges' | 'list' | 'matrix'
export type Graph = {
  labels: string[]
  edges: [string, string][]
  directed: boolean
  adjacent: Map<string, string[]>
}

export const maxNodes = 60
export const normalize = (s: string) => s.trim().toUpperCase()
export const tokens = (s: string) =>
  normalize(s)
    .split(/[\s,]+/)
    .filter(Boolean)
const collator = new Intl.Collator('en', { numeric: true })
export const compare = (a: string, b: string) =>
  collator.compare(a, b) || a.localeCompare(b, 'en')

export function fromExercise(g: Exercise): Graph {
  return parseGraph(
    'edges',
    g.edges.map(([a, b]) => a + ' ' + b).join('\n'),
    Object.keys(g.positions).join(' '),
    false,
  )
}

// An optional labels row also defines isolated vertices and matrix order.
export function parseGraph(
  format: Format,
  input: string,
  vertices: string,
  directed: boolean,
): Graph {
  const adjacent = new Map<string, string[]>()
  const edges: [string, string][] = []
  const labels = tokens(vertices)
  if (new Set(labels).size !== labels.length)
    throw new Error(
      'Each vertex label must appear only once in the vertices field.',
    )
  function add(label: string) {
    if (!/^[A-Z0-9_]{1,8}$/.test(label))
      throw new Error('Use 1–8 letters, digits or underscores per vertex.')
    if (!adjacent.has(label)) adjacent.set(label, [])
    if (adjacent.size > maxNodes) throw new Error('Use at most 60 vertices.')
  }
  labels.forEach(add)
  function edge(a: string, b: string) {
    add(a)
    add(b)
    if (adjacent.get(a)!.includes(b)) return
    adjacent.get(a)!.push(b)
    if (!directed && a !== b) adjacent.get(b)!.push(a)
    edges.push([a, b])
  }
  const rows = normalize(input)
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (format === 'matrix') {
    const n = rows.length
    if (!n || n > maxNodes || (labels.length && labels.length !== n))
      throw new Error('Use a square matrix with one row per vertex (1–60).')
    const matrix = rows.map((row) =>
      /^[01]+$/.test(row) ? [...row] : tokens(row),
    )
    if (
      matrix.some(
        (row) => row.length !== n || row.some((v) => v !== '0' && v !== '1'),
      )
    )
      throw new Error('Every row must have ' + n + ' values, all 0 or 1.')
    if (!labels.length) for (let i = 1; i <= n; i++) labels.push(String(i))
    labels.forEach(add)
    matrix.forEach((row, i) =>
      row.forEach((v, j) => {
        if (!directed && matrix[j][i] !== v)
          throw new Error(
            'An undirected matrix must be symmetric. Check the entries or select Directed.',
          )
        if (v === '1') edge(labels[i], labels[j])
      }),
    )
  } else if (format === 'list') {
    const seen = new Set<string>()
    for (const row of rows) {
      const parts = row.split(':')
      if (parts.length !== 2)
        throw new Error('Write one list per line, for example A: B C.')
      const source = parts[0].trim()
      add(source)
      if (seen.has(source))
        throw new Error('Combine both lists for ' + source + ' into one line.')
      seen.add(source)
      const explicit = tokens(parts[1])
      for (const dest of explicit) edge(source, dest)
      // An earlier row may already have inserted the reverse undirected edge.
      adjacent.set(source, [
        ...new Set([...explicit, ...adjacent.get(source)!]),
      ])
    }
  } else {
    for (const row of rows) {
      for (const pair of row
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)) {
        if (!directed && /->|→/.test(pair))
          throw new Error(
            'Select Directed for arrows, or use A B for an undirected edge.',
          )
        const parts = pair
          .replaceAll('->', ' ')
          .replaceAll(/[→–-]/g, ' ')
          .trim()
          .split(/\s+/)
        if (
          parts.length !== 2 ||
          (pair.match(/->|[→–-]/g)?.length ?? 0) > 1 ||
          /^[→–-]|[→–-]$/.test(pair)
        )
          throw new Error(
            'Use one pair per line or comma, for example A B, B C. Put isolated nodes in Vertices.',
          )
        edge(parts[0], parts[1])
      }
    }
  }
  if (!adjacent.size) throw new Error('Enter at least one vertex or edge.')
  return { labels: [...adjacent.keys()], edges, directed, adjacent }
}

export function readAnswer(text: string, g: Graph) {
  const clean = normalize(text).replace(/->|→/g, ' ')
  return g.labels.every((v) => v.length === 1)
    ? [...clean.replace(/[\s,]+/g, '')]
    : tokens(clean)
}
