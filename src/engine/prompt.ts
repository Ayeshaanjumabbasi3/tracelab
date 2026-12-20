import { normalize, parseGraph, type Graph, type Format } from './graph'
import { initialRules, traverse, type Rules } from './traverse'
import type { Task } from './questions'

export type Draft = {
  graph: Graph
  rules: Rules
  task: Task
  step: number
  notes: string[]
}
const pair = /\( *([A-Z0-9_]{1,8}) *, *([A-Z0-9_]{1,8}) *\)/g

function searchRules(s: string, notes: string[]) {
  const dfs = /\b(DFS|DEPTH[- ]FIRST|POSTORDER|PREORDER|STACK)\b/.test(s)
  const bfs = /\b(BFS|BREADTH[- ]FIRST|QUEUE|SHORTEST|DISTANCE|LEVEL)\b/.test(s)
  if (dfs && bfs)
    throw new Error(
      'Choose one search in your prompt. Use Compare to see both runs.',
    )
  if (/\b(WEIGHTED|DIJKSTRA|BELLMAN|KRUSKAL|PRIM)\b/.test(s))
    throw new Error('This checker supports unweighted BFS and DFS questions.')
  if (!dfs && !bfs) notes.push('Assumed breadth-first search.')
  const algorithm = dfs ? 'DFS' : 'BFS'
  const directed = /\bDIRECTED\b|->|→/.test(s)
  if (directed && /\bUNDIRECTED\b/.test(s))
    throw new Error(
      'Arrows or directed instructions conflict with “undirected”. Check the graph direction.',
    )
  if (!directed && !/\bUNDIRECTED\b/.test(s))
    notes.push('Assumed undirected edges.')

  return { algorithm, directed } as const
}
function edgeRows(s: string, notes: string[]) {
  let input = ''
  const section = /\bEDGES? ?(?::|=|ARE |IS ) ?([^.;}\n]+)/.exec(s)?.[1]
  const pairs = [...s.matchAll(pair)].map((m) => m[1] + ' ' + m[2])
  const lines = s
    .split('\n')
    .map((row) => row.trim())
    .filter(
      (row) =>
        /^[A-Z0-9_]{1,8}(?: +| *[→–-]>? *)[A-Z0-9_]{1,8}$/.test(row) &&
        !/^(BFS|DFS|START|TARGET|FROM|SOURCE|QUESTION) /.test(row),
    )
  if (pairs.length) input = pairs.join(',')
  else if (section)
    input = section.replaceAll(/[{}]/g, '').replaceAll(/\bAND\b/g, ',')
  else input = lines.join(',')
  if (!input && /(?:,|→|->)/.test(s)) input = s

  if (input.trim()) {
    const parts = input.split(',').map((v) => v.trim())
    if (parts.every((v) => /^[A-Z]{2}$/.test(v))) {
      input = parts.map((v) => v[0] + ' ' + v[1]).join(',')
      notes.push(
        'Read two-letter pairs as separate vertices. Check the diagram.',
      )
    }
  }

  return input
}
function readGraph(s: string, directed: boolean, notes: string[]) {
  const vertices =
    s
      .match(/\b(?:VERTICES|NODES) *[:=] *([^.;\n}]+)/)?.[1]
      .replaceAll(/[{}]/g, '') ?? ''
  let format: Format = 'edges'
  let input = ''
  const lists = s
    .split('\n')
    .filter(
      (row) =>
        /^[A-Z0-9_]{1,8} *:/.test(row.trim()) &&
        !/^(?:VERTICES|NODES|EDGES?|BFS|DFS|START|TARGET|GRAPH|QUESTION|ORDER|SOURCE|MATRIX) *:/i.test(
          row.trim(),
        ),
    )
  const matrix = s
    .split('\n')
    .filter((row) => /^[01][01 ,\t]*$/.test(row.trim()))
  if (matrix.length > 1) {
    input = matrix.join('\n')
    format = 'matrix'
  } else if (lists.length) {
    input = lists.join('\n')
    format = 'list'
  } else {
    input = edgeRows(s, notes)
  }
  if (!input.trim() && !vertices.trim())
    throw new Error(
      'No graph found. Add a line like “Edges: A-B, A-C, B-D” or use My own graph.',
    )

  return parseGraph(format, input, vertices, directed)
}

function readEndpoints(s: string, graph: Graph, notes: string[]) {
  const from = s.replaceAll(/\bSTART(?:ING)? (?:AT|FROM|WITH)\b/g, 'FROM')
  const src =
    /\b(?:START|STARTING|FROM|SOURCE|ROOT)\b ?[:=]? ?(?:(?:NODE|VERTEX) )?([A-Z0-9_]+)\b/.exec(
      from,
    )?.[1]
  const targetText = s.replaceAll(/\b(?:REACHING|PARENT OF)\b/g, 'TARGET')
  const target =
    /\b(?:TO|TARGET|GOAL|UNTIL|REACH)\b ?[:=]? ?(?:(?:NODE|VERTEX) )?([A-Z0-9_]+)\b/.exec(
      targetText,
    )?.[1]
  if (src && !graph.adjacent.has(src))
    throw new Error('Start ' + src + ' is missing. Check the vertex names.')
  if (!src) notes.push('Start defaults to ' + graph.labels[0] + '.')
  if (target && !graph.adjacent.has(target))
    throw new Error('Target ' + target + ' is missing. Check the vertex names.')

  return { src, target }
}
function questionType(s: string) {
  const atLevel = s.match(/\bLEVEL *(\d+)\b/)
  const atStep = s.match(/\b(?:STEP|AFTER) *(\d+)\b/)
  let task: Task = 'visit'
  if (/\b(DISTANCE|NUMBER OF EDGES|HOW MANY EDGES)\b/.test(s)) task = 'distance'
  else if (s.includes('SHORTEST PATH')) task = 'path'
  else if (s.includes('PARENT OF')) task = 'parent'
  else if (atLevel) task = 'level'
  else if (/\b(POSTORDER|FINISH(?:ING)? ORDER)\b/.test(s)) task = 'finish'
  else if (atStep && /\b(QUEUE|STACK)\b/.test(s)) task = 'frontier'

  if (task === 'visit' && /\b(QUEUE|STACK)\b/.test(s) && !atStep)
    throw new Error(
      'Specify a step for a queue or stack, such as “queue after step 2”.',
    )
  return { task, step: Number(atLevel?.[1] ?? atStep?.[1] ?? 1) }
}
function neighbourOrder(s: string, task: Task, notes: string[]) {
  let order: Rules['order'] = 'asc'
  if (/\b(DESCENDING|REVERSE ALPHABETICAL)\b/.test(s)) order = 'desc'
  else if (/\b(LISTED|AS GIVEN|INPUT ORDER)\b/.test(s)) order = 'listed'
  else if (task === 'visit' && /\b(ANY ORDER|ANY VALID|TIES FREE)\b/.test(s))
    order = 'any'
  else if (!/\b(ASCENDING|ALPHABETICAL|ALPHABETICALLY)\b/.test(s))
    notes.push('Using ascending neighbour order.')

  return order
}
function readScope(s: string, task: Task, target?: string): Rules['scope'] {
  if (task !== 'visit') return 'reachable'
  if (target) return 'target'
  return /\b(ALL COMPONENTS|EVERY COMPONENT|ENTIRE GRAPH)\b/.test(s)
    ? 'all'
    : 'reachable'
}
// A constrained worksheet grammar. Always show its interpretation before use.
export function interpret(text: string): Draft {
  if (!text.trim() || text.length > 12000)
    throw new Error('Enter a question up to 12,000 characters.')
  const s = normalize(text)
    .replaceAll('\r', '')
    .replaceAll('\t', ' ')
    .replaceAll(/ +/g, ' ')
  const notes: string[] = []

  const { algorithm, directed } = searchRules(s, notes)
  const graph = readGraph(s, directed, notes)
  const { src, target } = readEndpoints(s, graph, notes)
  const { task, step } = questionType(s)
  if (task === 'finish' && algorithm !== 'DFS')
    throw new Error('Finish order requires DFS.')
  if (!target && ['distance', 'parent', 'path'].includes(task))
    throw new Error('Specify a target vertex.')

  const order = neighbourOrder(s, task, notes)
  const scope = readScope(s, task, target)
  const rules: Rules = {
    ...initialRules,
    algorithm,
    order,
    scope,
    start: src ?? graph.labels[0],
    target: target ?? graph.labels.at(-1)!,
  }
  if (step > graph.labels.length)
    throw new Error('The requested step exceeds the graph size.')
  if (
    (task === 'frontier' || task === 'level') &&
    step > traverse(graph, rules, [], true).visits.length
  )
    throw new Error(
      'The requested step or level exceeds the number of reachable vertices.',
    )
  return { graph, rules, task, step, notes }
}
