import { useState } from 'react'
import { customMethods, customQuestion } from './custom'
import type { Problem } from './model'
import { PdfButton } from './PdfButton'
import { Card } from './Card'

export function Own() {
  const [method, setMethod] = useState(customMethods[0])
  const string = customMethods.indexOf(method) >= 4
  const [edges, setEdges] = useState('A B 4\nA C 2\nC B 1\nB D 3\nC D 7')
  const [text, setText] = useState('ABABABACABA')
  const [pattern, setPattern] = useState('ABABA')
  const [from, setFrom] = useState('A')
  const [to, setTo] = useState('D')
  const [error, setError] = useState('')
  const [q, setQ] = useState<Problem>()
  const [answers, setAnswers] = useState<string[]>([])
  const [graded, setGraded] = useState(false)
  function apply() {
    try {
      const task = customQuestion(
        method,
        string ? text : edges,
        string ? pattern : from,
        to,
      )
      setQ(task)
      setGraded(false)
      setAnswers(task.fields.map(() => ''))
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }
  if (q) {
    const sheet = {
      title: q.title,
      subtitle: 'Custom exercise',
      questions: [q],
    }
    return (
      <>
        <Card
          q={q}
          index={0}
          graded={graded}
          answers={answers}
          write={(j, v) => setAnswers(answers.map((s, i) => (i === j ? v : s)))}
        />
        <div className="toolbar">
          <button
            type="button"
            className="primary"
            onClick={() => setGraded(!graded)}
          >
            {graded ? 'Edit answers' : 'Check answers'}
          </button>
          <button type="button" onClick={() => setQ(undefined)}>
            Edit question
          </button>
          <PdfButton sheet={sheet} />
          {graded && <PdfButton sheet={sheet} solutions />}
        </div>
      </>
    )
  }
  return (
    <section>
      <h2>Use your own input</h2>
      <label>
        <span>Algorithm for custom question</span>
        <select
          value={method}
          onChange={(e) => {
            setMethod(e.target.value)
            setError('')
          }}
        >
          {customMethods.map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </label>
      {string ? (
        <>
          <label>
            <span>Text (A–D, up to 30 letters)</span>
            <input
              value={text}
              maxLength={30}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <label>
            <span>Pattern (1–8 letters)</span>
            <input
              value={pattern}
              maxLength={8}
              onChange={(e) => setPattern(e.target.value)}
            />
          </label>
        </>
      ) : (
        <>
          <label>
            {method === 'Bellman-Ford' ? 'Directed' : 'Undirected'} edges · one
            per line, e.g. A B 4
            <textarea
              value={edges}
              maxLength={350}
              rows={6}
              onChange={(e) => setEdges(e.target.value)}
            />
          </label>
          <div className="generated-fields">
            {method !== 'Kruskal' && (
              <label>
                <span>Starting vertex</span>
                <input
                  maxLength={1}
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
            )}
            {(method === 'Dijkstra' || method === 'Bellman-Ford') && (
              <label>
                <span>Destination vertex</span>
                <input
                  maxLength={1}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
            )}
          </div>
        </>
      )}
      <button type="button" className="primary" onClick={apply}>
        Build my question
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
