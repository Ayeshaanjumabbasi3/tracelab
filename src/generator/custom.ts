import { routeProblem, treeProblem, type Edge } from './networks'
import { methods, matchProblem } from './matching'
export const customMethods = [
  'Dijkstra',
  'Bellman-Ford',
  'Prim',
  'Kruskal',
  ...methods,
]
export function customQuestion(
  method: string,
  raw: string,
  from: string,
  to: string,
) {
  const patternMethod = methods.find((v) => v === method)
  if (patternMethod)
    return matchProblem(
      patternMethod,
      raw.trim().toUpperCase(),
      from.toUpperCase().trim(),
    )
  if (!customMethods.includes(method))
    throw new Error('Choose an available algorithm.')
  const source = from.trim().toUpperCase()
  const target = to.trim().toUpperCase()
  const directed = method === 'Bellman-Ford'
  const { nodes, edges } = readEdges(method, raw, directed)
  const start = method === 'Kruskal' ? edges[0].a : source
  if (!nodes.has(start))
    throw new Error('Choose a starting vertex in your graph.')
  const graph = {
    nodes: [start, ...[...nodes].filter((n) => n !== start)],
    directed,
    edges,
  }
  if (method === 'Kruskal' || method === 'Prim')
    return treeProblem(graph, method === 'Prim')
  if (!nodes.has(target) || start === target)
    throw new Error('Choose a different destination in your graph.')
  return routeProblem(graph, target)
}

function readEdges(method: string, raw: string, directed: boolean) {
  const nodes = new Set<string>(),
    seen = new Set<string>()
  const edges: Edge[] = []
  for (const row of raw
    .trim()
    .toUpperCase()
    .split(/[,;\n]+/)) {
    const parts = row.trim().split(/\s+/)
    const [a, b, w] = parts
    if (
      parts.length !== 3 ||
      !/^[A-Z]$/.test(a) ||
      !/^[A-Z]$/.test(b) ||
      a === b ||
      !/^-?\d{1,3}$/.test(w)
    )
      throw new Error(
        'Use one edge per line with two different letters and an integer cost from -999 to 999.',
      )
    if (method === 'Dijkstra' && +w < 0)
      throw new Error(
        'Dijkstra requires nonnegative weights. Try directed Bellman-Ford.',
      )
    const pair = directed
      ? a + b
      : [a, b].sort((x, y) => x.localeCompare(y, 'en')).join('')
    if (seen.has(pair))
      throw new Error('Remove the duplicate edge ' + a + b + '.')
    seen.add(pair)
    nodes.add(a)
    nodes.add(b)
    edges.push({ a, b, weight: Number(w) })
  }
  if (nodes.size > 10 || edges.length > 20)
    throw new Error('Use up to 10 vertices and 20 edges.')
  return { nodes, edges }
}
