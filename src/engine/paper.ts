import { forest, isCycle, isTopological, type EdgeKind } from './forest'
import { readAnswer, normalize, type Graph } from './graph'
import { evaluate } from './questions'
import { traverse, type Rules } from './traverse'

export type Field = {
  label: string
  example: string
  why: string
  choices?: string[]
  check: (value: string) => boolean
}
export type Question = {
  title: string
  prompt: string
  fields: Field[]
  columns?: string[]
}
export type Paper = { graph: Graph; rules: Rules; questions: Question[] }

function exact(
  label: string,
  example: string,
  why: string,
  choices?: string[],
): Field {
  return {
    label,
    example,
    why,
    choices,
    check: (value) => normalize(value) === normalize(example),
  }
}
function sequence(
  g: Graph,
  label: string,
  nodes: string[],
  why: string,
): Field {
  const example = nodes.join(' ') || '-'
  return {
    label,
    example,
    why,
    check: (value) =>
      nodes.length
        ? readAnswer(value, g).join(' ') === example
        : value.trim() === '-',
  }
}

function orders(graph: Graph, rules: Rules): Question[] {
  const bfs = traverse(graph, { ...rules, algorithm: 'BFS' }, [], true)
  const dfs = traverse(graph, { ...rules, algorithm: 'DFS' }, [], true)
  const steps = [
    ...new Set([
      1,
      Math.ceil(bfs.visits.length / 2),
      Math.max(1, bfs.visits.length - 1),
    ]),
  ]
  const snapshot = steps.flatMap((i) => {
    const bf = bfs.frames[i],
      df = dfs.frames[i]
    const prev = dfs.frames[i - 1].finished.length
    const popped = df.finished.slice(prev)
    return [
      sequence(
        graph,
        'Queue after ' + i,
        bf.frontier,
        'Remove ' +
          bfs.visits[i - 1] +
          '. Append only newly discovered neighbours behind the nodes already waiting.',
      ),
      sequence(
        graph,
        'Stack after ' + i,
        df.frontier,
        'Enter ' +
          dfs.visits[i - 1] +
          '. ' +
          (popped.length
            ? 'Return from ' + popped.join(', ') + '.'
            : 'This branch still has work.'),
      ),
    ]
  })
  return [
    {
      title: 'Visit orders',
      prompt:
        'Start at ' +
        rules.start +
        '. Visit only reachable vertices. Write BFS dequeue order and recursive DFS preorder.',
      fields: [
        sequence(
          graph,
          'BFS',
          bfs.visits,
          'Process the oldest waiting vertex first. Enqueue unseen neighbours together.',
        ),
        sequence(
          graph,
          'DFS',
          dfs.visits,
          'Follow the first unseen neighbour until the branch is exhausted, then return.',
        ),
      ],
    },
    {
      title: 'Queue & stack',
      prompt:
        'After each indicated number of visits, give the BFS queue front to back and the DFS call stack bottom to top after all forced returns. Use - for empty.',
      columns: ['BFS queue', 'DFS stack'],
      fields: snapshot,
    },
  ]
}
function routes(graph: Graph, rules: Rules): Question {
  const label = rules.start + ' → ' + rules.target
  const fields = (['distance', 'path'] as const).map((task) => {
    const grade = (text: string) =>
      evaluate(
        graph,
        { ...rules, algorithm: 'BFS' },
        { task, vertex: rules.target, step: 0 },
        text,
      )
    const distance = task === 'distance'
    return {
      label: distance ? 'Distance' : 'Shortest path',
      example: grade('').expected,
      why: distance
        ? 'Count edges on a shortest route. The source has distance zero.'
        : 'Any shortest route using existing edges in the right direction earns credit.',
      check: (value: string) => grade(value).correct,
    }
  })
  return {
    title: 'Shortest route',
    prompt:
      label +
      '. Give the minimum number of edges and one shortest path including both endpoints. If unreachable, enter - in both fields.',
    fields,
  }
}
type Forest = ReturnType<typeof forest>
function times(f: Forest, graph: Graph): Question {
  const labels = graph.labels.slice(0, 4)
  const fields = labels.flatMap((v) => {
    const stamp = f.stamps.get(v)!
    return [
      exact(
        v + ' parent',
        stamp.parent ?? '-',
        stamp.parent
          ? 'First discovered from ' + stamp.parent + '.'
          : 'This vertex starts a new tree.',
      ),
      exact(
        v + ' discovery',
        String(stamp.enter),
        'Record a tick on first entering ' + v + '.',
      ),
      exact(
        v + ' finish',
        String(stamp.exit),
        'Record another tick after all children of ' + v + ' return.',
      ),
    ]
  })
  return {
    title: 'DFS timestamps',
    prompt:
      'Traverse the entire forest, starting a new tree at the next unvisited vertex in the chosen order. Tick once on entry and once on exit, starting at 1. Use - for a root parent.',
    columns: ['Parent', 'Discovery', 'Finish'],
    fields,
  }
}
const reasons: Record<EdgeKind, string> = {
  tree: 'This edge first discovers a vertex.',
  back: 'This edge closes a cycle to an ancestor or itself.',
  forward:
    'An ancestor points to a descendant discovered through another edge.',
  cross: 'These two DFS time intervals are disjoint.',
}
function edgeTypes(f: Forest, graph: Graph): Question {
  const kinds = graph.directed
    ? ['tree', 'back', 'forward', 'cross']
    : ['tree', 'back']
  const selected = new Set(
    kinds
      .map((k) => f.edges.find((e) => e.kind === k))
      .filter((e) => e !== undefined),
  )
  for (const e of f.edges) if (selected.size < 4) selected.add(e)
  const fields = f.edges
    .filter((e) => selected.has(e))
    .map(({ a, b, kind }) => {
      const interval = (v: string) =>
        v + ' [' + f.stamps.get(v)!.enter + ', ' + f.stamps.get(v)!.exit + ']'
      return exact(
        a + (graph.directed ? ' → ' : ' — ') + b,
        kind,
        interval(a) + ' · ' + interval(b) + '. ' + reasons[kind],
        kinds,
      )
    })
  if (!fields.length)
    fields.push(
      exact(
        'Trees in the forest',
        String(graph.labels.length),
        'Every isolated vertex is its own tree.',
      ),
    )
  return {
    title: 'DFS forest',
    prompt: graph.edges.length
      ? 'Classify each edge in the full DFS forest. A self-loop counts as a back edge.'
      : 'There are no edges. How many trees does the full DFS forest contain?',
    fields,
  }
}
function proof(f: Forest, graph: Graph): Question {
  const hasCycle = f.cycle.length > 0
  const mode = graph.directed ? 'give any topological order' : 'enter -'
  const alternative = graph.directed ? [...f.finish].reverse().join(' ') : '-'
  const example = hasCycle ? f.cycle.join(' ') : alternative
  const fallback = graph.directed
    ? 'Every edge points from an earlier to a later vertex. Reverse finish order gives one solution.'
    : 'Every edge is a tree edge. No cycle exists.'
  function check(value: string) {
    if (hasCycle) return isCycle(graph, readAnswer(value, graph))
    if (graph.directed) return isTopological(graph, readAnswer(value, graph))
    return value.trim() === '-'
  }
  return {
    title: 'Cycle check',
    prompt:
      'Check the whole graph. If cyclic, write one simple cycle and repeat its start at the end. Otherwise, ' +
      mode +
      '.',
    fields: [
      exact(
        'Contains a cycle?',
        hasCycle ? 'Yes' : 'No',
        'A back edge in the full DFS forest indicates a cycle.',
        ['Yes', 'No'],
      ),
      {
        label: 'Evidence',
        example,
        why: hasCycle
          ? 'Follow a tree path and close it with a back edge. Any valid simple cycle earns credit.'
          : fallback,
        check,
      },
    ],
  }
}

export function makePaper(graph: Graph, settings: Rules): Paper {
  const rules: Rules = {
    ...settings,
    scope: 'reachable',
    order: settings.order === 'any' ? 'asc' : settings.order,
  }
  const f = forest(graph, rules)
  return {
    graph,
    rules,
    questions: [
      ...orders(graph, rules),
      routes(graph, rules),
      times(f, graph),
      edgeTypes(f, graph),
      proof(f, graph),
    ],
  }
}
