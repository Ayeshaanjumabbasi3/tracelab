import { Card } from './Card'
import { useState, useEffect, useCallback, useRef } from 'react'
import { LearnerPanel, useLearner, type Learner } from './Learner'
import { Teacher } from './Teacher'
import { Own } from './Own'
import { plan, score as grade, download, type Draft } from './study'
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
import type { Worksheet } from './model'
import './generator.css'

const groups = [...new Set(catalogue.map(([group]) => group))]
function Builder({
  start,
}: {
  readonly start: (s: Spec, minutes?: number) => void
}) {
  const [minutes, setMinutes] = useState('0')
  const [prompt, setPrompt] = useState('')
  const [problem, setProblem] = useState('')
  const [mask, setMask] = useState(allMask)
  const [level, setLevel] = useState(3)
  const [count, setCount] = useState(String(catalogue.length))
  const [saved, setSaved] = useState('')
  const [error, setError] = useState('')
  const chosen = catalogue.filter((_, i) => mask & (1 << i)).length
  const valid =
    Number.isInteger(+minutes) &&
    +minutes >= 0 &&
    +minutes <= 180 &&
    Number.isInteger(+count) &&
    +count >= 1 &&
    +count <= maxCount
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
        <div className="ask">
          <label>
            <span>Describe your practice set</span>
            <input
              maxLength={240}
              value={prompt}
              placeholder="Give me 8 hard questions on KMP and Huffman"
              onChange={(e) => setPrompt(e.target.value)}
            />
          </label>
          <button
            type="button"
            onClick={() => {
              try {
                const spec = plan(prompt, 0)
                setLevel(spec.level)
                setCount(String(spec.count))
                setMask(spec.mask)
                setProblem('Review the selected topics before generating.')
              } catch (e) {
                setProblem((e as Error).message)
              }
            }}
          >
            Apply request
          </button>
          {problem && <p role="status">{problem}</p>}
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
          Practise the five new topics · Heaps and distribution sorts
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
          <label>
            <span>Mock exam minutes (0 for untimed)</span>
            <input
              type="number"
              value={minutes}
              min="0"
              max="180"
              onChange={(e) => setMinutes(e.target.value)}
            />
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
              start({ mask, level, count: +count, seed: freshSeed() }, +minutes)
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
            A code restores the questions. Use Save and exit to keep a draft in
            your profile.
          </small>
        </section>
      </aside>
    </div>
  )
}
type QuizProps = {
  spec: Spec
  sheet: Worksheet
  reset: () => void
  again: () => void
  student: Learner
  end: number
  draft?: Draft
}
function Quiz({
  spec,
  sheet,
  reset,
  again,
  student,
  end,
  draft,
}: Readonly<QuizProps>) {
  const [answers, setAnswers] = useState(
    () => draft?.answers ?? sheet.questions.map((q) => q.fields.map(() => '')),
  )
  const [graded, setGraded] = useState(false)
  const [hidden, setHidden] = useState<number[]>([])
  const [confirm, setConfirm] = useState('')
  const [copied, setCopied] = useState('')
  const [now, setNow] = useState(Date.now)
  const [retry, setRetry] = useState(false)
  const finished = useRef(false)
  const timeLeft = Math.max(0, Math.ceil((end - now) / 1000))
  const finish = useCallback(() => {
    if (finished.current) return
    finished.current = true
    setGraded(true)
    setConfirm('')
    if (!retry) {
      const history = [
        ...student.book.history,
        { paper: code(spec), time: Date.now(), scores: grade(sheet, answers) },
      ].slice(-50)
      const saved = student.book.draft
      student.save({
        history,
        draft: saved?.paper === code(spec) ? undefined : saved,
      })
    }
  }, [student, answers, spec, sheet, retry])
  useEffect(() => {
    if (!end || graded || retry) return
    const tick = () => {
      const t = Date.now()
      setNow(t)
      if (t >= end) finish()
    }
    tick()
    const id = setInterval(tick, 500)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [end, graded, finish, retry])
  function save() {
    student.save({
      ...student.book,
      draft: { paper: code(spec), answers, end },
    })
    reset()
  }
  function submit() {
    download(
      'TraceLab-' + student.name + '.json',
      JSON.stringify({ name: student.name, paper: code(spec), answers }),
    )
  }
  const flat = answers.flat()
  const filled = flat.filter((s) => s.trim()).length
  const marks = sheet.questions.map(
    (q, i) =>
      q.fields.filter((f, j) => graded && f.check(answers[i][j])).length,
  )
  const score = marks.reduce((a, b) => a + b, 0)
  function write(i: number, j: number, v: string) {
    if (end && !retry && Date.now() >= end) {
      finish()
      return
    }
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
    else if (confirm === 'grade') finish()
    else if (confirm === 'save') save()
    else {
      setRetry(true)
      finished.current = false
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
          {!graded && !retry && (
            <button
              type="button"
              onClick={() =>
                student.book.draft && !draft ? setConfirm('save') : save()
              }
            >
              Save and exit
            </button>
          )}
          {graded && !retry && (
            <button type="button" onClick={submit}>
              Download submission (.json)
            </button>
          )}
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
          Use spaces or commas between values. Save and exit before refreshing.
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
        {!!end && !graded && !retry && (
          <b role="timer">
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}{' '}
            left
          </b>
        )}
        {confirm ? (
          <>
            <b>
              {confirm === 'save' ? 'Replace your previous saved paper?' : ''}
              {confirm === 'grade'
                ? 'Submit with ' + (flat.length - filled) + ' blank fields?'
                : confirm !== 'save' && 'Replace the current answers?'}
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

const tabs = ['Papers', 'Custom question', 'My progress', 'Teacher']
export function Generator({ visible }: { readonly visible: boolean }) {
  const student = useLearner()
  const [tab, setTab] = useState(tabs[0])
  const [quiz, setQuiz] = useState<{
    spec: Spec
    sheet: Worksheet
    end: number
    draft?: Draft
  }>()
  const [error, setError] = useState('')
  function start(spec: Spec, minutes = 0, draft?: Draft) {
    try {
      const end = draft?.end ?? (minutes ? Date.now() + minutes * 60000 : 0)
      setQuiz({ spec, sheet: buildPaper(spec), end, draft })
      setTab(tabs[0])
      setError('')
    } catch (e) {
      setError((e as Error).message)
    }
  }
  function resume() {
    const d = student.book.draft
    if (d) start(readCode(d.paper), 0, d)
  }
  if (!visible && !quiz) return null
  return (
    <div className="generator" hidden={!visible}>
      <p className="eyebrow">
        Question generator / {catalogue.length} algorithms / {student.name}
      </p>
      <h1>{quiz ? 'Your practice paper' : 'Learning studio'}</h1>
      {(error || student.notice) && (
        <p role="alert">{error || student.notice}</p>
      )}
      {quiz ? (
        <Quiz
          key={code(quiz.spec)}
          {...quiz}
          student={student}
          reset={() => setQuiz(undefined)}
          again={() => start({ ...quiz.spec, seed: freshSeed() })}
        />
      ) : (
        <>
          <div className="toolbar studio-tabs">
            {tabs.map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
            {student.book.draft && tab === tabs[0] && (
              <button type="button" onClick={resume}>
                Resume saved paper
              </button>
            )}
          </div>
          {tab === tabs[0] && <Builder start={start} />}
          {tab === tabs[1] && <Own />}
          {tab === tabs[2] && (
            <LearnerPanel student={student} start={start} resume={resume} />
          )}
          {tab === tabs[3] && <Teacher />}
        </>
      )}
    </div>
  )
}
