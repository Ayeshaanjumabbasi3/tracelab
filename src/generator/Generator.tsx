import { Replay } from './Replay'
import { useState } from 'react'
import {
  allMask,
  heapMask,
  buildPaper,
  catalogue,
  code,
  levels,
  maxCount,
  readCode,
  type Spec,
} from './build'
import { freshSeed } from '../engine/practice'
import { PdfButton } from './PdfButton'
import type { Problem, Worksheet } from './model'
import './generator.css'

const groups = [...new Set(catalogue.map(([group]) => group))]
function Builder({ start }: { readonly start: (s: Spec) => void }) {
  const [mask, setMask] = useState(allMask)
  const [level, setLevel] = useState(3)
  const [count, setCount] = useState(String(catalogue.length))
  const [saved, setSaved] = useState('')
  const [error, setError] = useState('')
  const chosen = catalogue.filter((_, i) => mask & (1 << i)).length
  const valid = Number.isInteger(+count) && +count >= 1 && +count <= maxCount
  function replay() {
    try {
      start(readCode(saved))
    } catch (e) {
      setError((e as Error).message)
    }
  }
  return (
    <div className="builder">
      <section>
        <div className="row">
          <h2>Choose your topics</h2>
          <button
            type="button"
            onClick={() => setMask(mask === allMask ? 0 : allMask)}
          >
            {mask === allMask ? 'Clear topics' : 'Select all'}
          </button>
        </div>
        <button
          type="button"
          className="sort-preset"
          onClick={() => {
            setMask(heapMask)
            setCount(
              String(catalogue.filter((_, i) => heapMask & (1 << i)).length),
            )
          }}
        >
          Practise the five new topics
        </button>
        {groups.map((group) => (
          <fieldset key={group}>
            <legend>{group}</legend>
            <div className="topic-pills">
              {catalogue.map(
                ([name, title], i) =>
                  name === group && (
                    <button
                      type="button"
                      key={title}
                      aria-pressed={Boolean(mask & (1 << i))}
                      onClick={() => setMask(mask ^ (1 << i))}
                    >
                      {title}
                    </button>
                  ),
              )}
            </div>
          </fieldset>
        ))}
      </section>
      <aside>
        <section className="make-card">
          <small>YOUR PAPER</small>
          <h2>
            {chosen} {chosen === 1 ? 'topic' : 'topics'} selected
          </h2>
          <label>
            <span>Questions per paper</span>
            <input
              type="number"
              min="1"
              max={maxCount}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </label>
          <label>
            <span>Difficulty</span>
            <select value={level} onChange={(e) => setLevel(+e.target.value)}>
              {levels.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <p>
            Choose 1–{maxCount} questions. Generate another paper any time for
            new inputs.
          </p>
          {valid && +count < chosen && (
            <p>
              The paper will sample {count} different topics. Choose at least{' '}
              {chosen} questions to cover them all.
            </p>
          )}
          <button
            type="button"
            disabled={!chosen || !valid}
            onClick={() =>
              start({ mask, level, count: +count, seed: freshSeed() })
            }
          >
            Generate paper →
          </button>
        </section>
        <section className="replay">
          <h2>Reopen a paper</h2>
          <label>
            <span>Paper code</span>
            <input
              maxLength={48}
              placeholder="TL1-…"
              value={saved}
              onChange={(e) => {
                setSaved(e.target.value)
                setError('')
              }}
            />
          </label>
          <button type="button" onClick={replay} disabled={!saved.trim()}>
            Load paper
          </button>
          {error && <p role="alert">{error}</p>}
          <small>
            A code restores the questions. Your answers stay in this session.
          </small>
        </section>
      </aside>
    </div>
  )
}
type QuestionProps = {
  q: Problem
  index: number
  answers: string[]
  write: (j: number, v: string) => void
  graded: boolean
}
function Card({ q, index, answers, write, graded }: Readonly<QuestionProps>) {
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
type QuizProps = {
  spec: Spec
  sheet: Worksheet
  reset: () => void
  again: () => void
}
function Quiz({ spec, sheet, reset, again }: Readonly<QuizProps>) {
  const [answers, setAnswers] = useState(() =>
    sheet.questions.map((q) => q.fields.map(() => '')),
  )
  const [graded, setGraded] = useState(false)
  const [hidden, setHidden] = useState<number[]>([])
  const [confirm, setConfirm] = useState('')
  const [copied, setCopied] = useState('')
  const flat = answers.flat()
  const filled = flat.filter((s) => s.trim()).length
  const marks = sheet.questions.map(
    (q, i) =>
      q.fields.filter((f, j) => graded && f.check(answers[i][j])).length,
  )
  const score = marks.reduce((a, b) => a + b, 0)
  function write(i: number, j: number, v: string) {
    setAnswers((previous) =>
      previous.map((row, k) =>
        k === i ? row.map((s, c) => (c === j ? v : s)) : row,
      ),
    )
  }
  function request(action: string) {
    if (filled) {
      setConfirm(action)
      return
    }
    if (action === 'new') again()
    else reset()
  }
  function proceed() {
    if (confirm === 'new') again()
    else if (confirm === 'reset') reset()
    else if (confirm === 'grade') {
      setGraded(true)
      setConfirm('')
    } else {
      setAnswers(
        answers.map((row, i) =>
          marks[i] === row.length ? row : row.map(() => ''),
        ),
      )
      setHidden(marks.flatMap((m, i) => (m === answers[i].length ? [i] : [])))
      setGraded(false)
      setConfirm('')
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(code(spec))
      setCopied('Copied')
    } catch {
      setCopied('Select the code to copy it manually.')
    }
  }
  return (
    <>
      <section className="paper-bar" id="paper-top">
        <div className="row">
          <div>
            <div className="eyebrow">
              {levels[spec.level]} / {spec.count} questions
            </div>
            <code>{code(spec)}</code>
          </div>
          <strong>
            {graded
              ? 'Score ' + score + ' / ' + flat.length
              : filled + ' / ' + flat.length + ' filled'}
          </strong>
        </div>
        <div className="toolbar">
          <PdfButton sheet={sheet} />
          {graded && <PdfButton sheet={sheet} solutions />}
          <button type="button" onClick={copy}>
            Copy code
          </button>
          <button type="button" onClick={() => request('new')}>
            New inputs
          </button>
          <button type="button" onClick={() => request('reset')}>
            Change topics
          </button>
        </div>
        {copied && <small>{copied}</small>}
        <small>
          Use spaces or commas between values. Save the code before refreshing.
          PDF questions contain no answers.
        </small>
      </section>
      {sheet.questions.map((q, i) =>
        !graded && hidden.includes(i) ? null : (
          <Card
            key={i + '-' + q.title}
            q={q}
            index={i}
            answers={answers[i]}
            write={(j, v) => write(i, j, v)}
            graded={graded}
          />
        ),
      )}
      <section className="grade-bar" aria-label="Paper actions">
        {confirm ? (
          <>
            <b>
              {confirm === 'grade'
                ? 'Submit with ' + (flat.length - filled) + ' blank fields?'
                : 'Replace the current answers?'}
            </b>
            <div className="toolbar">
              <button type="button" className="primary" onClick={proceed}>
                Confirm
              </button>
              <button type="button" onClick={() => setConfirm('')}>
                Cancel
              </button>
            </div>
          </>
        ) : (
          <>
            <strong>
              {graded
                ? 'Score ' + score + ' / ' + flat.length
                : filled + ' / ' + flat.length + ' filled'}
            </strong>
            {!graded && (
              <button
                type="button"
                className="primary"
                onClick={() => setConfirm('grade')}
              >
                Check paper
              </button>
            )}
            {graded && score < flat.length && (
              <button type="button" onClick={() => setConfirm('retry')}>
                Retry missed questions
              </button>
            )}
            {graded && <a href="#paper-top">Back to results</a>}
          </>
        )}
      </section>
    </>
  )
}
export function Generator({ visible }: { readonly visible: boolean }) {
  const [quiz, setQuiz] = useState<{ spec: Spec; sheet: Worksheet }>()
  const [error, setError] = useState('')
  function start(spec: Spec) {
    try {
      setQuiz({ spec, sheet: buildPaper(spec) })
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }
  if (!visible && !quiz) return null
  return (
    <div className="generator" hidden={!visible}>
      <p className="eyebrow">
        Question generator / {catalogue.length} algorithms
      </p>
      <h1>{quiz ? 'Your practice paper' : 'Build a practice paper'}</h1>
      {error && <p role="alert">{error}</p>}
      {quiz ? (
        <Quiz
          key={code(quiz.spec)}
          {...quiz}
          reset={() => setQuiz(undefined)}
          again={() => start({ ...quiz.spec, seed: freshSeed() })}
        />
      ) : (
        <Builder start={start} />
      )}
    </div>
  )
}
