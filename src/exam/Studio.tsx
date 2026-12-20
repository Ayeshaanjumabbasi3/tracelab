import { useEffect, useState } from 'react'
import type { Graph } from '../engine/graph'
import type { Rules } from '../engine/traverse'
import {
  type Attempt,
  type Change,
  startExam,
  updateExam,
  retryMissed,
  report,
} from '../engine/exam'
import { Setup } from './Setup'
import { Sheet, Results } from './Sheet'
import './exam.css'

type Props = {
  graph: Graph
  rules: Rules
  ur: boolean
  active: boolean
  onBegin: () => void
}
function Printable({ attempt: a }: { readonly attempt: Attempt }) {
  const { paper } = a
  const { graph, rules } = paper
  const marked = a.ended !== null
  const result = marked ? report(a) : null
  return (
    <article className="paper-copy">
      <h2>
        TraceLab · {a.title} · {marked ? 'Marked review' : 'Worksheet'}
      </h2>
      <p>
        Start {rules.start} · {rules.order} order ·{' '}
        {graph.directed ? 'Directed' : 'Undirected'} · One mark per field. Write
        - for empty.
      </p>
      {result && (
        <p>
          <strong>
            Score · {result.score} / {result.total}
          </strong>
        </p>
      )}
      <p>Vertex order · {graph.labels.join(' ')}</p>
      {graph.labels.map((v) => (
        <div key={v}>
          {v} → {graph.adjacent.get(v)!.join(' ') || '∅'}
        </div>
      ))}
      {paper.questions.map((q, i) => (
        <div key={q.title}>
          <h3>
            {i + 1}. {q.title} · {q.fields.length} marks
          </h3>
          <p>{q.prompt}</p>
          {q.fields.map((f, j) => (
            <div className="print-field" key={f.label}>
              <b>{f.label}</b> {f.choices?.join(' / ')}
              {marked && (
                <div>
                  {f.check(a.answers[i][j]) ? 'Correct' : 'Missed'} ·{' '}
                  {a.answers[i][j].trim() || 'Blank'} · Example {f.example}
                  <p>{f.why}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </article>
  )
}
export function Studio({ graph, rules, ur, active, onBegin }: Readonly<Props>) {
  const [attempt, setAttempt] = useState<Attempt>()
  const running = attempt?.ended === null
  function send(event: Change) {
    const now = Date.now()
    setAttempt((old) => old && updateExam(old, event, now))
  }
  useEffect(() => {
    if (!running) return
    const tick = () => send({ type: 'tick' })
    const timer = globalThis.setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      globalThis.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])
  if (!active) return null
  if (!attempt)
    return (
      <div className="studio">
        <Setup
          graph={graph}
          rules={rules}
          ur={ur}
          begin={(paper, title, minutes) => {
            if (paper.graph === graph) onBegin()
            setAttempt(startExam(paper, title, minutes, Date.now()))
          }}
        />
      </div>
    )
  return (
    <div className="studio">
      <div className="screen-copy">
        {running ? (
          <Sheet attempt={attempt} send={send} ur={ur} />
        ) : (
          <Results
            attempt={attempt}
            retry={() => setAttempt(retryMissed(attempt, Date.now()))}
            reset={() => setAttempt(undefined)}
            ur={ur}
          />
        )}
      </div>
      <Printable attempt={attempt} />
    </div>
  )
}
