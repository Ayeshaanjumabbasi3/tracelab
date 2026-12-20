import { compare, type Graph } from './graph'

export type Rules = {
  algorithm: 'BFS' | 'DFS'
  order: 'asc' | 'desc' | 'listed' | 'any'
  scope: 'reachable' | 'all' | 'target'
  start: string
  target: string
}
export type Frame = {
  frontier: string[]
  choices: string[]
  finished: string[]
}
export const initialRules: Rules = {
  algorithm: 'BFS',
  order: 'asc',
  scope: 'reachable',
  start: 'A',
  target: '',
}

export function traverse(
  g: Graph,
  r: Rules,
  moves: readonly string[],
  solve = false,
) {
  const bfs = r.algorithm === 'BFS'
  const any = r.order === 'any'
  const visits: string[] = []
  const seen = new Set<string>()
  const parents = new Map<string, string | null>()
  const depths = new Map<string, number>()
  const stack: string[] = []
  const finished: string[] = []
  // Siblings enqueued at the same time form a block. Flexible BFS permits
  // permutations inside the oldest block only, never across parents.
  const blocks: string[][] = []
  const frames: Frame[] = []
  function ordered(v: string[]) {
    if (r.order === 'listed' || any) return v
    const sorted = [...v].sort(compare)
    return r.order === 'desc' ? sorted.reverse() : sorted
  }
  function children(n: string) {
    return ordered(g.adjacent.get(n)!.filter((v) => !seen.has(v)))
  }
  function discover(n: string, parent: string | null) {
    seen.add(n)
    parents.set(n, parent)
    depths.set(n, parent === null ? 0 : depths.get(parent)! + 1)
  }
  if (
    !g.adjacent.has(r.start) ||
    (r.scope === 'target' && !g.adjacent.has(r.target))
  )
    throw new Error('Invalid start or target')
  type Failure = {
    node: string
    reason:
      'unknown' | 'extra' | 'repeat' | 'early' | 'unseen' | 'order' | 'depth'
  }
  let failure: Failure | undefined
  let root: string | undefined = r.start
  while (true) {
    const stopped = r.scope === 'target' && visits.includes(r.target)
    let choices: string[] = []
    if (!stopped) {
      if (!bfs) {
        // A frame is taken after returning from exhausted calls and before
        // descending to the next child.
        while (stack.length && !children(stack.at(-1)!).length)
          finished.push(stack.pop()!)
      }
      if (
        !blocks.length &&
        !stack.length &&
        r.scope === 'all' &&
        visits.length
      ) {
        const remaining = ordered(g.labels.filter((n) => !seen.has(n)))
        const proposed = moves[visits.length]
        root = any && remaining.includes(proposed) ? proposed : remaining[0]
        if (any) choices = remaining
      }
      if (root && bfs) {
        discover(root, null)
        blocks.push([root])
        root = undefined
      }
      if (!choices.length) {
        if (bfs) choices = blocks[0] ?? []
        else if (root) choices = [root]
        else if (stack.length) choices = children(stack.at(-1)!)
      }
    }
    const allowed = any ? [...choices] : choices.slice(0, 1)
    const frontier = bfs ? blocks.flat() : [...stack]
    frames.push({ frontier, choices: allowed, finished: [...finished] })
    const node = solve ? allowed[0] : moves[visits.length]
    if (node === undefined) break
    if (!allowed.includes(node)) {
      let reason: Failure['reason']
      if (!g.adjacent.has(node)) reason = 'unknown'
      else if (!allowed.length) reason = 'extra'
      else if (visits.includes(node)) reason = 'repeat'
      else if (bfs) reason = seen.has(node) ? 'early' : 'unseen'
      else reason = choices.includes(node) ? 'order' : 'depth'
      failure = { node, reason }
      break
    }
    visits.push(node)
    if (bfs) {
      blocks[0].splice(blocks[0].indexOf(node), 1)
      if (!blocks[0].length) blocks.shift()
      const added = children(node)
      for (const child of added) discover(child, node)
      if (added.length) blocks.push(added)
    } else {
      discover(node, stack.at(-1) ?? null)
      stack.push(node)
      root = undefined
    }
  }
  return { visits, frames, parents, depths, failure }
}
