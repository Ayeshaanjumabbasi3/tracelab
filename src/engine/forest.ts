import { compare, type Graph } from './graph'
import type { Rules } from './traverse'

export type EdgeKind = 'tree' | 'back' | 'forward' | 'cross'
type Stamp = { enter: number; exit: number; parent: string | null }

// Run the complete forest so an unreachable cycle is still reported.
export function forest(g: Graph, rules: Rules) {
  const stamps = new Map<string, Stamp>()
  const finish: string[] = []
  let clock = 0
  function ordered(list: string[]) {
    if (rules.order === 'listed') return list
    const sorted = [...list].sort(compare)
    return rules.order === 'desc' ? sorted.reverse() : sorted
  }
  function visit(node: string, parent: string | null) {
    const stamp = { enter: ++clock, exit: 0, parent }
    stamps.set(node, stamp)
    for (const next of ordered(g.adjacent.get(node)!)) {
      if (!stamps.has(next)) visit(next, node)
    }
    stamp.exit = ++clock
    finish.push(node)
  }
  visit(rules.start, null)
  for (const node of ordered(g.labels)) if (!stamps.has(node)) visit(node, null)

  function classify(a: string, b: string): EdgeKind {
    const u = stamps.get(a)!,
      v = stamps.get(b)!
    if (v.parent === a || (!g.directed && u.parent === b)) return 'tree'
    if (!g.directed || (v.enter <= u.enter && u.exit <= v.exit)) return 'back'
    if (u.enter < v.enter && v.exit < u.exit) return 'forward'
    return 'cross'
  }
  const edges = g.edges.map(([a, b]) => ({ a, b, kind: classify(a, b) }))
  const back = edges.find((e) => e.kind === 'back')
  const cycle: string[] = []
  if (back) {
    let { a, b } = back
    if (stamps.get(a)!.enter < stamps.get(b)!.enter) [a, b] = [b, a]
    cycle.push(a)
    while (a !== b) {
      a = stamps.get(a)!.parent!
      cycle.push(a)
    }
    cycle.reverse().push(b)
  }
  return { stamps, finish, edges, cycle }
}

export function isCycle(g: Graph, path: string[]) {
  const last = path.length - 1
  if (last < 1 || path[0] !== path[last] || (!g.directed && last === 2))
    return false
  const body = path.slice(0, last)
  return (
    new Set(body).size === last &&
    body.every((v, i) => g.adjacent.get(v)?.includes(path[i + 1]))
  )
}

export function isTopological(g: Graph, order: string[]) {
  if (!g.directed || order.length !== g.labels.length) return false
  const pos = new Map(order.map((v, i) => [v, i]))
  return (
    g.labels.every((v) => pos.has(v)) &&
    g.edges.every(([a, b]) => pos.get(a)! < pos.get(b)!)
  )
}
