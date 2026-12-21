import { Coach } from './Coach'
import { useState } from 'react'
import { Replay } from './Replay'
import type { Problem } from './model'
type QuestionProps = {
  q: Problem
  index: number
  answers: string[]
  write: (j: number, v: string) => void
  graded: boolean
}
export function Card({
  q,
  index,
  answers,
  write,
  graded,
}: Readonly<QuestionProps>) {
  const [show, setShow] = useState(false)
  return (
    <section className="generated-question">
      <div className="row">
        <h2>
          {index + 1}. {q.title}
        </h2>
        <small>{q.fields.length} marks</small>
      </div>
      <p>{q.prompt}</p>
      <div className="input-data">
        {q.data.map((row) => (
          <p key={row}>{row}</p>
        ))}
      </div>
      <div className="generated-fields">
        {q.fields.map((field, j) => (
          <div key={field.label}>
            <label>
              <span>{field.label}</span>
              <input
                maxLength={600}
                autoComplete="off"
                spellCheck={false}
                value={answers[j]}
                readOnly={graded}
                onChange={(e) => write(j, e.target.value)}
              />
            </label>
            {graded && (
              <strong
                className={
                  field.check(answers[j]) ? 'right-answer' : 'missed-answer'
                }
              >
                {field.check(answers[j]) ? 'Correct' : 'Missed'}
              </strong>
            )}
          </div>
        ))}
      </div>
      {graded && (
        <div>
          <button
            type="button"
            aria-expanded={show}
            onClick={() => setShow(!show)}
          >
            {show ? 'Hide solution' : 'Show worked solution'}
          </button>
          {show && (
            <div className="solution-trace">
              <Coach question={q} answers={answers} />
              {q.frames && <Replay frames={q.frames} topic={q.title} />}
              {q.fields.map((f) => (
                <p key={f.label}>
                  <b>
                    {f.label} · {f.example}
                  </b>
                  <br />
                  {f.why}
                </p>
              ))}
              <ol>
                {q.steps.map((s, i) => (
                  <li key={i + '-' + s}>{s}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
