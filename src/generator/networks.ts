import {
  field,
  nodesField,
  type Random,
  type Problem,
  type Network,
} from './model'
import { parseGraph } from '../engine/graph'
import { initialRules, traverse } from '../engine/traverse'

export type Edge = { a: string; b: string; weight: number }
export type Weighted = Omit<Network, 'edges'> & { edges: Edge[] }
function network(r: Random, tier: number, negative: boolean): Weighted {
  const nodes = r
    .shuffle([...'ABCDEFGHJKLMNPQRSTUVWXYZ'])
    .slice(0, 5 + tier * 2)
  const order = r.shuffle(nodes)
  const pairs: [string, string][] = []
  const extra: [string, string][] = []
  // Orient edges by this ordering to make a reachable DAG when negative costs are used.
  for (let i = 1; i < order.length; i++) {
    const parent = r.int(0, i - 1)
    for (let j = 0; j < i; j++)
      (j === parent ? pairs : extra).push([order[j], order[i]])
  }
  pairs.push(...r.shuffle(extra).slice(0, 2 + tier * 2))
  const weights = r.numbers(pairs.length, 1, 32)
  if (negative) weights[r.int(0, order.length - 2)] *= -1
  const edges = r.shuffle(
    pairs.map(([a, b], i) => ({ a, b, weight: weights[i] })),
  )
  // Keep source first and put the other labels in a shuffled display order.
  return {
    nodes: [order[0], ...nodes.filter((n) => n !== order[0])],
    edges,
    directed: negative,
  }
}
function arcs(g: Weighted) {
  if (g.directed) return g.edges
  return g.edges.flatMap(({ a, b, weight }) => [
    { a, b, weight },
    { a: b, b: a, weight },
  ])
}
const edgeName = (e: Edge) => e.a + e.b
const edgeList = (g: Weighted) =>
  g.edges.map((e) => edgeName(e) + '=' + e.weight).join(', ')
const display = (nodes: string[], dist: Map<string, number>) =>
  nodes
    .map((v) => (Number.isFinite(dist.get(v)) ? String(dist.get(v)) : 'inf'))
    .join(' ')

export function shortest(g: Weighted, source: string) {
  const dist = new Map(g.nodes.map((n) => [n, n === source ? 0 : Infinity]))
  const steps: string[] = []
  const order: string[] = []
  const snapshots: number[][] = []
  const links = arcs(g)
  function relax({ a, b, weight }: Edge) {
    const cost = dist.get(a)! + weight
    if (cost >= dist.get(b)!) return false
    dist.set(b, cost)
    return true
  }
  if (g.directed) {
    for (let i = 1; i < g.nodes.length; i++) {
      const changes = links.filter(relax)
      snapshots.push([...dist.values()])
      steps.push(
        'Pass ' +
          i +
          ' / ' +
          display(g.nodes, dist) +
          ' / ' +
          (changes.map(edgeName).join(', ') || 'no change'),
      )
      if (!changes.length) break
    }
  } else {
    const pending = new Set(g.nodes)
    while (pending.size) {
      const [first, ...rest] = pending
      const v = rest.reduce(
        (a, b) => (dist.get(a)! <= dist.get(b)! ? a : b),
        first,
      )
      pending.delete(v)
      order.push(v)
      for (const e of links) if (e.a === v && pending.has(e.b)) relax(e)
      snapshots.push([...dist.values()])
      steps.push('Settle ' + v + ' / ' + display(g.nodes, dist))
    }
  }
  if (links.some((e) => dist.get(e.a)! + e.weight < dist.get(e.b)!))
    throw new Error(
      'A reachable negative cycle prevents finite shortest distances.',
    )
  return { dist, steps, order, snapshots }
}
function validRoute(g: Weighted, dest: string, cost: number, input: string) {
  const path = [...input.toUpperCase().replaceAll(/->|→|[\s,]/g, '')]
  if (
    path[0] !== g.nodes[0] ||
    path.at(-1) !== dest ||
    new Set(path).size !== path.length
  )
    return false
  const links = arcs(g)
  return (
    path
      .slice(1)
      .reduce(
        (total, b, i) =>
          total +
          (links.find((e) => e.a === path[i] && e.b === b)?.weight ?? Infinity),
        0,
      ) === cost
  )
}
function oneRoute(g: Weighted, dest: string, dist: Map<string, number>) {
  const links = arcs(g)
  const seen = new Set<string>()
  function find(v: string): string[] | undefined {
    if (v === g.nodes[0]) return [v]
    if (seen.has(v)) return undefined
    seen.add(v)
    for (const e of links) {
      if (e.b !== v || dist.get(e.a)! + e.weight !== dist.get(v)) continue
      const before = find(e.a)
      if (before) return [...before, v]
    }
    return undefined
  }
  const route = find(dest)
  if (!route) throw new Error('No route from the source to this destination.')
  return route
}
export function routes(r: Random, tier: number, negative: boolean): Problem {
  const graph = network(r, tier, negative)
  return routeProblem(graph, graph.nodes[r.int(1, graph.nodes.length - 1)])
}
export function routeProblem(graph: Weighted, dest: string): Problem {
  const { nodes, directed: negative } = graph
  const { dist, steps, order, snapshots } = shortest(graph, nodes[0])
  if (!Number.isFinite(dist.get(dest)))
    throw new Error('The destination is unreachable. Check edge directions.')

  const route = nodesField(
    'One shortest path',
    oneRoute(graph, dest, dist),
    'Follow edges whose costs exactly account for the distance changes.',
  )
  const fields = [
    field(
      'Final distances',
      display(nodes, dist),
      'Write one distance per vertex in the given order.',
    ),
    {
      ...route,
      check: (s: string) => validRoute(graph, dest, dist.get(dest)!, s),
    },
  ]
  if (!negative)
    fields.push(
      nodesField(
        'Settlement order',
        order,
        'Take the lowest tentative distance, breaking ties by the stated order.',
      ),
    )
  return {
    frames: snapshots.map((values, i) => ({
      values,
      caption: steps[i].split(' / ')[0],
      labels: nodes,
    })),
    title: negative ? 'Bellman-Ford' : 'Dijkstra',
    graph,
    prompt:
      'Find all distances from ' +
      nodes[0] +
      ' (use inf for unreachable vertices) and a shortest path to ' +
      dest +
      '. ' +
      (negative
        ? 'Relax directed edges in listed order, updating immediately. Stop after a pass with no changes or V - 1 passes.'
        : 'Settle every vertex. Break ties using the given vertex order.'),
    data: [
      'Vertex order: ' + nodes.join(' '),
      (negative ? 'Directed edges (AB means A to B): ' : 'Undirected edges: ') +
        edgeList(graph),
    ],
    fields,
    steps,
  }
}
export function spanning(g: Weighted, prim: boolean) {
  const sorted = [...g.edges].sort((a, b) => a.weight - b.weight)
  const visited = new Set([g.nodes[0]])
  const component = new Map(g.nodes.map((v) => [v, v]))
  const taken: Edge[] = [],
    steps: string[] = []
  let total = 0
  while (taken.length < g.nodes.length - 1) {
    const edge = sorted.find((e) =>
      prim
        ? visited.has(e.a) !== visited.has(e.b)
        : component.get(e.a) !== component.get(e.b),
    )
    if (!edge) throw new Error('Disconnected graph')
    taken.push(edge)
    visited.add(edge.a)
    visited.add(edge.b)
    const old = component.get(edge.b)
    for (const v of g.nodes)
      if (component.get(v) === old) component.set(v, component.get(edge.a)!)
    total += edge.weight
    steps.push(
      'Add ' +
        edgeName(edge) +
        ' for ' +
        edge.weight +
        '. Running cost = ' +
        total +
        '.',
    )
  }
  return { taken, total, steps }
}
export function mst(r: Random, tier: number, prim: boolean): Problem {
  const graph = network(r, tier, false)
  return treeProblem(graph, prim)
}
export function treeProblem(graph: Weighted, prim: boolean): Problem {
  const { taken, total, steps } = spanning(graph, prim)
  const sequence = field(
    'Accepted edges',
    taken.map(edgeName).join(' '),
    prim
      ? 'Choose the cheapest edge leaving the current tree.'
      : 'Process edges by increasing weight, skipping cycles.',
  )
  function check(s: string) {
    const edges = s
      .trim()
      .toUpperCase()
      .split(/[\s,]+/)
    return (
      edges.length === taken.length &&
      taken.every((e, i) => edges[i] === e.a + e.b || edges[i] === e.b + e.a)
    )
  }
  return {
    frames: taken.map((_, i) => ({
      caption: steps[i],
      values: taken.slice(0, i + 1).map((e) => e.weight),
      labels: taken.slice(0, i + 1).map(edgeName),
    })),
    title: prim ? 'Prim' : 'Kruskal',
    graph,
    prompt:
      'Build a minimum spanning tree. ' +
      (prim
        ? 'Start at ' + graph.nodes[0] + '. '
        : 'Scan edges by increasing weight. ') +
      'Break equal weights by input order. List accepted edges in order as pairs such as AB CD, then give the cost.',
    data: ['Undirected edges: ' + edgeList(graph)],
    fields: [
      { ...sequence, check },
      field('Total cost', total, 'Sum only the accepted edge weights.'),
    ],
    steps,
  }
}
export function walk(r: Random, tier: number, dfs: boolean): Problem {
  const { nodes, edges } = network(r, tier, false)
  const directed = tier === 2
  const graph = { nodes, edges: edges.map(({ a, b }) => ({ a, b })), directed }
  const order = r.int(0, 1) ? 'asc' : 'desc'
  const g = parseGraph(
    'edges',
    edges.map((e) => e.a + ' ' + e.b).join(','),
    nodes.join(' '),
    directed,
  )
  const trace = traverse(
    g,
    { ...initialRules, algorithm: dfs ? 'DFS' : 'BFS', start: nodes[0], order },
    [],
    true,
  )
  const at = r.int(1, nodes.length - 1),
    kind = dfs ? 'Stack' : 'Queue'
  const fields = [
    nodesField(
      'Visit order',
      trace.visits,
      'Apply the same neighbour rule at every vertex.',
    ),
    nodesField(
      kind + ' after ' + at,
      trace.frames[at].frontier,
      'Take the snapshot before the next visit.',
    ),
  ]
  if (dfs)
    fields.push(
      nodesField(
        'Finish order',
        trace.frames.at(-1)!.finished,
        'Record a vertex each time a recursive call returns.',
      ),
    )
  return {
    title: dfs ? 'DFS' : 'BFS',
    prompt:
      'Start at ' +
      nodes[0] +
      '. Use ' +
      (order === 'asc' ? 'ascending' : 'descending') +
      ' alphabetical neighbours. Give the ' +
      (dfs
        ? 'recursive preorder, finish order and active stack bottom to top after forced returns.'
        : 'dequeue order and queue front to back.') +
      ' Take the snapshot after ' +
      at +
      ' visits.',
    graph,
    data: [
      (directed ? 'Directed (AB means A to B): ' : 'Undirected: ') +
        edges.map(edgeName).join(', '),
    ],
    fields,
    steps: trace.visits.map(
      (v, i) =>
        'Visit ' +
        v +
        ' / ' +
        kind +
        ' = ' +
        (trace.frames[i + 1].frontier.join(' ') || 'empty'),
    ),
  }
}
