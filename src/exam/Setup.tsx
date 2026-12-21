import { Download, OpenPaper } from './Exchange'
import { timeOptions, type parseShared } from '../engine/exchange'
import { useState } from 'react'
import { Diagram } from '../Diagram'
import type { Graph } from '../engine/graph'
import type { Rules } from '../engine/traverse'
import { makePaper, type Paper } from '../engine/paper'
import { examCode, generatedPaper } from '../engine/exam'
import { freshSeed, difficulties, type Level } from '../engine/practice'

type SetupProps = {
  graph: Graph
  rules: Rules
  begin: (paper: Paper, title: string, minutes: number) => void
  ur: boolean
}
const names = { asc: 'Ascending', desc: 'Descending', listed: 'Input order' }
export function Reference({
  paper,
}: {
  readonly paper: Pick<Paper, 'graph' | 'rules'>
}) {
  const { graph, rules } = paper
  return (
    <aside className="reference exam-card">
      <div className="row">
        <strong>{graph.directed ? 'Directed' : 'Undirected'} graph</strong>
        <small>
          {graph.labels.length} vertices · {graph.edges.length} edges
        </small>
      </div>
      <Diagram
        graph={graph}
        state={() => ['unseen', 'Vertex']}
        pick={() => undefined}
        disabled
      />
      <div className="exam-rule">
        <span>
          Start <b>{rules.start}</b>
        </span>
        <span>
          Order{' '}
          <b>{rules.order === 'any' ? 'Ascending' : names[rules.order]}</b>
        </span>
      </div>
      <details open={rules.order === 'listed'}>
        <summary>Adjacency list</summary>
        <p>Vertex order · {graph.labels.join(' ')}</p>
        {graph.labels.map((v) => (
          <p key={v}>
            <strong>{v}</strong> → {graph.adjacent.get(v)!.join(' ') || '∅'}
          </p>
        ))}
      </details>
    </aside>
  )
}
export function Setup({ graph, rules, begin, ur }: Readonly<SetupProps>) {
  const [source, setSource] = useState('current')
  const [shared, setShared] = useState<ReturnType<typeof parseShared> | null>(
    null,
  )
  const [level, setLevel] = useState<Level>('Medium')
  const [code, setCode] = useState('')
  const [minutes, setMinutes] = useState(0)
  const [error, setError] = useState('')
  const [order, setOrder] = useState<Rules['order']>(
    rules.order === 'any' ? 'asc' : rules.order,
  )
  const [start, setStart] = useState(rules.start)
  const [target, setTarget] = useState(rules.target)
  function launch() {
    if (source === 'shared') {
      if (shared) begin(shared.paper, 'Shared paper', minutes)
      return
    }
    if (source === 'current') {
      begin(
        makePaper(graph, { ...rules, start, target, order }),
        'My graph',
        minutes,
      )
      return
    }
    const title =
      source === 'code'
        ? code.trim().toUpperCase()
        : examCode(level, freshSeed())
    try {
      begin(generatedPaper(title), title, minutes)
    } catch (e) {
      setError((e as Error).message)
    }
  }
  const vertices = graph.labels.map((v) => <option key={v}>{v}</option>)
  return (
    <>
      <div className="exam-head">
        <div>
          <p className="eyebrow">Exam studio / 06 sections</p>
          <h1>{ur ? 'Apna test lein' : 'Test your graph skills'}</h1>
        </div>
      </div>
      <div className="exam-grid">
        <section className="exam-card setup">
          <h2>{ur ? 'Sawaal ka graph' : 'Choose a graph'}</h2>
          <div className="source">
            {['current', 'generate', 'code', 'shared'].map((v, i) => (
              <button
                type="button"
                key={v}
                aria-pressed={source === v}
                onClick={() => {
                  setSource(v)
                  if (v !== 'shared') setShared(null)
                  setError('')
                }}
              >
                {['Current graph', 'Generate', 'Exam code', 'Open paper'][i]}
              </button>
            ))}
          </div>
          {source === 'current' && (
            <>
              <p>
                {ur
                  ? 'Solve ya Import se graph badlein.'
                  : 'Use the graph from Solve. To change it, draw a graph or confirm an imported question first.'}
              </p>
              <div className="exam-settings">
                <label>
                  <span>Start vertex</span>
                  <select
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  >
                    {vertices}
                  </select>
                </label>
                <label>
                  <span>Route target</span>
                  <select
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                  >
                    {vertices}
                  </select>
                </label>
                <label>
                  <span>Neighbour order</span>
                  <select
                    value={order}
                    onChange={(e) => setOrder(e.target.value as Rules['order'])}
                  >
                    {Object.entries(names).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </>
          )}
          {source === 'shared' && (
            <>
              <OpenPaper
                open={(data) => {
                  setShared(data)
                  if (data) setMinutes(data.minutes)
                }}
              />
              {shared && (
                <div className="exam-note">
                  <strong>
                    {shared.paper.questions.length} sections · target{' '}
                    {shared.paper.rules.target}
                  </strong>
                  <p>
                    {shared.paper.questions.map((q) => q.title).join(' · ')}
                  </p>
                </div>
              )}
            </>
          )}
          {source === 'generate' && (
            <label>
              <span>Difficulty</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as Level)}
              >
                {difficulties.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
          )}
          {source === 'code' && (
            <label>
              <span>Exam code</span>
              <input
                value={code}
                maxLength={16}
                onChange={(e) => {
                  setCode(e.target.value)
                  setError('')
                }}
                placeholder="EX-M-42"
              />
            </label>
          )}
          <label>
            <span>Time limit</span>
            <select
              value={minutes}
              onChange={(e) => setMinutes(+e.target.value)}
            >
              {timeOptions.map((n) => (
                <option key={n} value={n}>
                  {n ? n + ' minutes' : 'Untimed'}
                </option>
              ))}
            </select>
          </label>
          <div className="exam-note">
            {ur
              ? 'Har khanay ka aik number hai. Waqt khatam hotay hi test jama ho ga.'
              : 'One mark per field. You can flag questions and return before submission. Timed exams submit automatically.'}
            <p>Switching tabs keeps your attempt and timer running.</p>
          </div>
          {error && <p role="alert">{error}</p>}
          <button
            type="button"
            className="primary"
            onClick={launch}
            disabled={source === 'shared' && !shared}
          >
            {ur ? 'Test shuru karein' : 'Start exam'} →
          </button>
          {source === 'current' && (
            <div className="share-paper">
              <Download
                paper={makePaper(graph, { ...rules, start, target, order })}
                minutes={minutes}
              />
              <small>
                Use PDF for printing. Choose JSON to reopen the questions in
                TraceLab. Neither file includes answers.
              </small>
            </div>
          )}
        </section>
        {shared && <Reference paper={shared.paper} />}
        {!shared &&
          (source === 'current' ? (
            <Reference
              paper={{ graph, rules: { ...rules, start, target, order } }}
            />
          ) : (
            <aside className="exam-card syllabus">
              <p className="eyebrow">On the paper</p>
              <h2>One graph, six questions</h2>
              <ol>
                {[
                  'BFS and DFS visit orders',
                  'Queue and call stack snapshots',
                  'Shortest route and distance',
                  'DFS parents and timestamps',
                  'Edge classification',
                  'Cycle or topological order',
                ].map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ol>
              <small>
                Easy uses an undirected graph. Medium and Hard use directed
                graphs. Share a generated code to give a classmate the same
                paper.
              </small>
            </aside>
          ))}
      </div>
    </>
  )
}
