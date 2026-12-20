import { ExportAttempt } from './Exchange'
import { useState } from 'react'
import { type Attempt, type Change, clock, report } from '../engine/exam'
import type { Question, Field } from '../engine/paper'
import { Reference } from './Setup'

type EntryProps = { field: Field; value: string; write: (text: string) => void }
function Entry({ field, value, write }: Readonly<EntryProps>) {
  if (field.choices)
    return (
      <select
        aria-label={field.label}
        value={value}
        onChange={(e) => write(e.target.value)}
      >
        <option value="">Select…</option>
        {field.choices.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    )
  return (
    <input
      type="text"
      aria-label={field.label}
      spellCheck={false}
      autoComplete="off"
      value={value}
      maxLength={1100}
      onChange={(e) => write(e.target.value)}
    />
  )
}
type FieldsProps = {
  question: Question
  values: string[]
  answer: (column: number, text: string) => void
}
function Fields({ question, values, answer }: Readonly<FieldsProps>) {
  const { fields, columns } = question
  function control(f: Field, j: number) {
    return (
      <Entry field={f} value={values[j]} write={(text) => answer(j, text)} />
    )
  }
  if (!columns)
    return (
      <div className="exam-inputs">
        {fields.map((f, j) => (
          <label key={f.label}>
            <span>{f.label}</span>
            {control(f, j)}
          </label>
        ))}
      </div>
    )
  const size = columns.length
  return (
    <div className="exam-scroll">
      <table>
        <thead>
          <tr>
            <th>{size === 2 ? 'Step' : 'Vertex'}</th>
            {columns.map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {fields.map((f, j) => {
            if (j % size) return null
            return (
              <tr key={f.label}>
                <th scope="row">
                  {size === 2
                    ? f.label.split(' ').at(-1)
                    : f.label.split(' ')[0]}
                </th>
                {fields.slice(j, j + size).map((cell, i) => (
                  <td key={cell.label}>{control(cell, j + i)}</td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
type SheetProps = {
  attempt: Attempt
  send: (event: Change) => void
  ur: boolean
}
export function Sheet({ attempt: a, send, ur }: Readonly<SheetProps>) {
  const [confirm, setConfirm] = useState(false)
  const { paper, index, answers, flags } = a
  const q = paper.questions[index]
  const flat = answers.flat()
  const count = flat.filter((v) => v.trim()).length
  const flagged = flags.filter(Boolean).length
  function go(i: number) {
    send({ type: 'go', index: i })
    setConfirm(false)
  }
  const remaining = a.deadline === null ? null : a.deadline - a.now
  return (
    <>
      <div className="exam-head">
        <div>
          <p className="eyebrow">
            {a.title} / {count} of {flat.length} filled
          </p>
          <h1>{ur ? 'Test jaari hai' : 'Exam in progress'}</h1>
        </div>
        <div
          className="timer"
          data-urgent={remaining !== null && remaining <= 60000}
        >
          <small>{remaining === null ? 'Elapsed' : 'Time left'}</small>
          <strong role="timer">{clock(remaining ?? a.now - a.started)}</strong>
        </div>
      </div>
      <button
        className="print-worksheet"
        type="button"
        onClick={() => globalThis.print()}
      >
        Print blank worksheet
      </button>
      <ExportAttempt attempt={a} />
      <progress aria-label="Fields answered" value={count} max={flat.length} />
      <div className="exam-grid">
        <Reference paper={paper} />
        <section className="exam-card exam-work">
          <nav aria-label="Exam sections">
            {paper.questions.map((item, i) => (
              <button
                type="button"
                key={item.title}
                aria-label={
                  'Section ' +
                  (i + 1) +
                  ' ' +
                  item.title +
                  (flags[i] ? ' flagged' : '')
                }
                aria-pressed={index === i}
                onClick={() => go(i)}
              >
                {i + 1}
                {flags[i] ? ' ⚑' : ''}
                {answers[i].every((v) => v.trim()) ? ' ✓' : ''}
              </button>
            ))}
          </nav>
          <div className="row">
            <p className="eyebrow">
              Question {index + 1} / {q.fields.length} marks
            </p>
            <button
              type="button"
              aria-pressed={flags[index]}
              onClick={() => send({ type: 'flag' })}
            >
              {flags[index] ? 'Unflag' : 'Flag for review'}
            </button>
          </div>
          <h2>{q.title}</h2>
          <p>{q.prompt}</p>
          <small>
            Separate labels with spaces or commas. Use a single hyphen (-) for
            an empty answer.
          </small>
          <Fields
            key={q.title}
            question={q}
            values={answers[index]}
            answer={(column, value) => send({ type: 'answer', column, value })}
          />
          <div className="toolbar">
            <button
              type="button"
              disabled={!index}
              onClick={() => go(index - 1)}
            >
              Previous
            </button>
            {index < paper.questions.length - 1 && (
              <button
                type="button"
                className="primary"
                onClick={() => go(index + 1)}
              >
                Next question →
              </button>
            )}
            <button type="button" onClick={() => setConfirm(true)}>
              {ur ? 'Jama karein' : 'Submit exam'}
            </button>
          </div>
          {confirm && (
            <div className="exam-note">
              <strong>Finish now?</strong> {flat.length - count} blank fields ·{' '}
              {flagged} flagged sections. Your answers will be locked.
              <div className="toolbar">
                <button
                  type="button"
                  className="primary"
                  onClick={() => send({ type: 'submit' })}
                >
                  Confirm submission
                </button>
                <button type="button" onClick={() => setConfirm(false)}>
                  Keep working
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

type ResultsProps = {
  openPlan: () => void
  attempt: Attempt
  retry: () => void
  reset: () => void
  ur: boolean
}
export function Results({
  attempt: a,
  retry,
  openPlan,
  reset,
  ur,
}: Readonly<ResultsProps>) {
  const { sections, score, total } = report(a)
  const missed = sections.filter((s) => s.score !== s.total).length
  return (
    <>
      <div className="exam-head">
        <div>
          <p className="eyebrow">
            {a.title} / {a.ended === a.deadline ? 'Time expired' : 'Submitted'}{' '}
            · {clock(a.now - a.started)}
          </p>
          <h1>{ur ? 'Test ka nateeja' : 'Exam review'}</h1>
        </div>
        <div className="timer">
          <small>Score · {Math.round((score / total) * 100)}%</small>
          <strong>
            {score} / {total}
          </strong>
        </div>
      </div>
      <div className="toolbar review-tools">
        <button type="button" onClick={openPlan}>
          {ur ? 'Mera plan' : 'View study plan'} →
        </button>
        {missed > 0 && (
          <button type="button" className="primary" onClick={retry}>
            Retry missed sections ({missed})
          </button>
        )}
        <ExportAttempt attempt={a} />
        <button type="button" onClick={reset}>
          New exam
        </button>
        <button type="button" onClick={() => globalThis.print()}>
          Print review
        </button>
      </div>
      <p>
        {missed
          ? 'A retry starts a fresh untimed attempt with just the missed sections. Print this review first to keep it.'
          : 'Full marks. Try a different graph or neighbour order.'}
      </p>
      <div className="exam-grid">
        <Reference paper={a.paper} />
        <div className="exam-review">
          <p>
            Each field earns one mark. A correct answer can differ from the
            example.
          </p>
          {a.paper.questions.map((q, i) => {
            const result = sections[i]
            return (
              <details key={q.title} open={result.score !== result.total}>
                <summary>
                  {i + 1}. {q.title} · {result.score}/{result.total}
                  {a.flags[i] ? ' · Flagged' : ''}
                </summary>
                <p>{q.prompt}</p>
                {q.fields.map((f, j) => (
                  <div
                    key={f.label}
                    className="exam-mark"
                    data-correct={result.marks[j]}
                  >
                    <strong>
                      {result.marks[j] ? '✓ Correct' : '× Missed'} · {f.label}
                    </strong>
                    <p>Your answer · {a.answers[i][j].trim() || 'Blank'}</p>
                    <p>
                      Example · <b>{f.example}</b>
                    </p>
                    <small>{f.why}</small>
                  </div>
                ))}
              </details>
            )
          })}
        </div>
      </div>
    </>
  )
}
