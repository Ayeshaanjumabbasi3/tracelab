import { useState } from 'react'
import { Diagram } from './Diagram'
import { parseGraph, type Graph, type Format } from './engine/graph'

type Props = {
  current?: Graph
  apply: (graph: Graph) => void
  cancel: () => void
  ur: boolean
}
const examples = {
  edges: 'A B, A C, B D, C D, D E',
  list: 'A: B C\nB: D\nC: D\nD: E\nE:',
  matrix: '0 1 1 0\n1 0 0 1\n1 0 0 1\n0 1 1 0',
}
export default function Editor({ current, apply, cancel, ur }: Props) {
  const t = (a: string, b: string) => (ur ? b : a)
  const [format, setFormat] = useState<Format>(current ? 'list' : 'edges')
  const [labels, setLabels] = useState(current?.labels.join(' ') ?? '')
  const [data, setData] = useState(
    current?.labels
      .map((v) => v + ': ' + current.adjacent.get(v)!.join(' '))
      .join('\n') ?? '',
  )
  const [directed, setDirected] = useState(current?.directed ?? false)
  const [source, setSource] = useState('')
  let graph: Graph | undefined
  let error = ''
  try {
    graph = parseGraph(format, data, labels, directed)
  } catch (e) {
    error = (e as Error).message
  }
  function draw(n: string) {
    if (!graph) return
    if (!source) {
      setSource(n)
      return
    }
    const pairs = graph.edges.filter(
      ([a, b]) =>
        !(a === source && b === n) && !(!directed && a === n && b === source),
    )
    if (pairs.length === graph.edges.length) pairs.push([source, n])
    setFormat('edges')
    setLabels(graph.labels.join(' '))
    setData(pairs.map((e) => e.join(' ')).join(', '))
    setSource('')
  }
  return (
    <section className="editor">
      <div className="row">
        <h2>{t('Build your question', 'Apna sawaal banayein')}</h2>
        <button onClick={cancel}>{t('Cancel', 'Band karein')}</button>
      </div>
      <div className="editgrid">
        <div className="fields">
          <label>
            {t('Input format', 'Graph ka format')}
            <select
              value={format}
              onChange={(e) => {
                setFormat(e.target.value as Format)
                setSource('')
              }}
            >
              <option value="edges">Edge list</option>
              <option value="list">Adjacency list</option>
              <option value="matrix">Adjacency matrix</option>
            </select>
          </label>
          <label>
            <input
              type="checkbox"
              checked={directed}
              onChange={() => {
                setDirected(!directed)
                setSource('')
              }}
            />
            {t('Directed', 'Aik taraf ke arrows')}
          </label>
          <label>
            {t('Vertices (optional)', 'Nodes (optional)')}
            <input
              placeholder="A B C D E"
              value={labels}
              onChange={(e) => {
                setLabels(e.target.value)
                setSource('')
              }}
            />
          </label>
          <small>
            {t(
              'Up to 60 labels, 1–8 letters, digits or underscores each. Include isolated vertices here.',
              '60 tak nodes, har naam mein 1–8 letters, digits ya underscore. Akeli nodes bhi yahan likhein.',
            )}
          </small>
          <label>
            {t('Graph data', 'Graph ka data')}
            <textarea
              rows={5}
              value={data}
              placeholder={examples[format]}
              onChange={(e) => {
                setData(e.target.value)
                setSource('')
              }}
            />
          </label>
          <small>
            {format === 'edges'
              ? t(
                  'One pair per line or comma. A B goes from A to B when directed.',
                  'Har edge alag line par ya comma se likhein.',
                )
              : format === 'list'
                ? t(
                    'One row per node, like A: B C.',
                    'Har node ki alag line, jaisay A: B C.',
                  )
                : t(
                    'Use a square 0/1 matrix. Default labels begin at 1.',
                    '0/1 ki square matrix likhein. Labels 1 se shuru hotay hain.',
                  )}
          </small>
          <div className="actions">
            <button
              onClick={() => {
                setData(examples[format])
                setLabels('')
                setSource('')
              }}
            >
              {t('Load example', 'Misaal')}
            </button>
            <button
              onClick={() => {
                setData('')
                setLabels('')
                setSource('')
              }}
            >
              {t('Clear', 'Saaf karein')}
            </button>
          </div>
        </div>
        <div className="preview">
          {graph ? (
            <>
              <small>
                {graph.labels.length} {t('vertices', 'nodes')} ·{' '}
                {graph.edges.length} edges
              </small>
              <Diagram
                graph={graph}
                pick={draw}
                state={(n) =>
                  n === source ? ['visited', 'selected'] : ['', 'connect']
                }
              />
              <p>
                {source
                  ? t(
                      'Choose a second node to toggle an edge from ',
                      'Doosri node chunein. Pehli node ',
                    ) + source
                  : t(
                      'Select two nodes to add or remove an edge. Drawing switches to edge list format.',
                      'Do nodes chun kar edge lagayein ya hatayein. Format edge list ho jaayega.',
                    )}
              </p>
            </>
          ) : (
            <p role={data || labels ? 'alert' : undefined}>
              {data || labels
                ? error
                : t(
                    'Enter vertex names to draw, or paste the graph from your question.',
                    'Draw karne ke liye nodes likhein ya graph paste karein.',
                  )}
            </p>
          )}
        </div>
      </div>
      <button
        className="primary"
        disabled={!graph}
        onClick={() => graph && apply(graph)}
      >
        {t('Use this graph', 'Ye graph istemal karein')}
      </button>
    </section>
  )
}
