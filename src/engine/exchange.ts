import { maxNodes, parseGraph, type Graph } from './graph'
import { makePaper, type Paper } from './paper'
import { initialRules } from './traverse'

export const topics = [
  'Visit orders',
  'Queue & stack',
  'Shortest route',
  'DFS timestamps',
  'DFS forest',
  'Cycle check',
] as const
export type Topic = (typeof topics)[number]
export const maxBytes = 128 * 1024
export const timeOptions = [0, 5, 10, 20, 30, 45]

export function requireValid(ok: unknown): asserts ok {
  if (!ok)
    throw new Error('Invalid TraceLab file. Check the format and version.')
}
export function record(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

export function selectTopics(paper: Paper, titles: unknown): Paper {
  requireValid(
    Array.isArray(titles) &&
      titles.length > 0 &&
      titles.length <= topics.length &&
      new Set(titles).size === titles.length,
  )
  const questions = titles.map((title) => {
    const q = paper.questions.find((item) => item.title === title)
    requireValid(q)
    return q
  })
  return { ...paper, questions }
}

// Only structural data goes into a shared file. Rebuild grading logic on import.
export function assignment(paper: Paper, minutes: number) {
  const { graph: g, rules: r } = paper
  return {
    format: 'tracelab-paper-1',
    minutes,
    vertices: g.labels,
    directed: g.directed,
    edges: g.edges,
    neighbours: g.labels.map((v) => g.adjacent.get(v)!),
    start: r.start,
    target: r.target,
    order: r.order,
    sections: paper.questions.map((q) => q.title),
  }
}

function label(v: unknown): v is string {
  return typeof v === 'string' && /^[A-Z0-9_]{1,8}$/.test(v)
}
function restoreOrder(g: Graph, rows: unknown) {
  requireValid(Array.isArray(rows) && rows.length === g.labels.length)
  for (const [i, v] of g.labels.entries()) {
    const row: unknown = rows[i]
    const allowed = new Set(g.adjacent.get(v))
    requireValid(
      Array.isArray(row) &&
        row.length === allowed.size &&
        new Set(row).size === allowed.size &&
        row.every((n) => allowed.has(n)),
    )
    g.adjacent.set(v, row)
  }
}
function graphOf(data: Record<string, unknown>) {
  const { vertices, directed, edges, neighbours } = data
  requireValid(
    Array.isArray(vertices) &&
      vertices.length > 0 &&
      vertices.length <= maxNodes &&
      vertices.every(label),
  )
  requireValid(
    typeof directed === 'boolean' &&
      Array.isArray(edges) &&
      edges.length <= vertices.length ** 2,
  )
  const input = edges
    .map((pair) => {
      requireValid(
        Array.isArray(pair) && pair.length === 2 && pair.every(label),
      )
      return pair.join(' ')
    })
    .join(',')
  const graph = parseGraph('edges', input, vertices.join(' '), directed)
  requireValid(
    graph.labels.length === vertices.length &&
      graph.edges.length === edges.length,
  )
  restoreOrder(graph, neighbours)
  return graph
}
export function decodePaper(data: unknown) {
  requireValid(record(data) && data.format === 'tracelab-paper-1')
  const { order, start, target, minutes } = data
  requireValid(typeof minutes === 'number' && timeOptions.includes(minutes))
  requireValid(order === 'asc' || order === 'desc' || order === 'listed')
  const graph = graphOf(data)
  requireValid(
    label(start) &&
      label(target) &&
      graph.adjacent.has(start) &&
      graph.adjacent.has(target),
  )
  const paper = makePaper(graph, { ...initialRules, start, target, order })
  return { paper: selectTopics(paper, data.sections), minutes }
}
export function parseShared(text: string) {
  requireValid(text.length <= maxBytes)
  return decodePaper(JSON.parse(text))
}
