import { Backup } from './Backup'
import { useState } from 'react'
import {
  adaptive,
  guest,
  topics,
  totals,
  parseBook,
  validName,
  type Book,
} from './study'
import { levels, type Spec } from './build'
import { freshSeed } from '../engine/practice'

const blank = (): Book => ({ history: [] })
const storageKey = (name: string) => 'tracelab.mixed.v1.' + name
export function useLearner() {
  const [name, setName] = useState(guest)
  const [book, setBook] = useState<Book>(blank)
  const [notice, setNotice] = useState('')
  function open(next: string) {
    if (!validName(next)) {
      setNotice(
        'Start with a letter and use 1–30 letters, digits, spaces, underscores or hyphens.',
      )
      return
    }
    try {
      const raw = next === guest ? null : localStorage.getItem(storageKey(next))
      setBook(raw ? parseBook(raw) : blank())
      setName(next)
      setNotice('')
    } catch {
      setNotice('Could not open that profile. Check browser storage.')
    }
  }
  function save(next: Book) {
    setBook(next)
    if (name === guest) return
    try {
      localStorage.setItem(storageKey(name), JSON.stringify(next))
      setNotice('')
    } catch {
      setNotice(
        'Browser storage is unavailable. Keep this tab open to retain your work.',
      )
    }
  }
  function clear() {
    try {
      localStorage.removeItem(storageKey(name))
      open(guest)
    } catch {
      setNotice('Could not remove the profile.')
    }
  }
  return { name, book, notice, open, save, clear }
}
export type Learner = ReturnType<typeof useLearner>
type Props = {
  readonly student: Learner
  readonly start: (spec: Spec) => void
  readonly resume: () => void
}
export function LearnerPanel({ student, start, resume }: Props) {
  const [input, setInput] = useState('')
  const [confirm, setConfirm] = useState(false)
  const { name, book, open } = student
  const rows = topics(book.history)
  const recommended = rows.length ? adaptive(book.history, 0) : undefined
  return (
    <div className="builder">
      <section>
        <h2>Progress for {name}</h2>
        {book.draft && (
          <button type="button" onClick={resume}>
            Resume saved paper
          </button>
        )}
        {recommended ? (
          <>
            <p>
              Based on the last {Math.min(10, book.history.length)} graded
              papers, your lowest accuracy is in <b>{rows[0].title}</b>. Try
              three {levels[recommended.level].toLowerCase()} questions.
            </p>
            <button
              type="button"
              className="primary"
              onClick={() => start({ ...recommended, seed: freshSeed() })}
            >
              Practise {rows[0].title}
            </button>
            {rows.map((row) => (
              <div key={row.title}>
                <div className="row">
                  <b>{row.title}</b>
                  <span>
                    {row.earned} / {row.max} marks
                  </span>
                </div>
                <progress
                  max={row.max}
                  value={row.earned}
                  aria-label={row.title}
                />
              </div>
            ))}
            <h2>Recent results</h2>
            {book.history
              .slice(-5)
              .reverse()
              .map((a) => (
                <div key={a.time}>
                  <b>{totals(a.scores).percent}%</b> ·{' '}
                  {new Date(a.time).toLocaleString()}
                  <br />
                  <code>{a.paper}</code>
                </div>
              ))}
          </>
        ) : (
          <p>
            Check a generated paper to see your marks by topic and get a
            recommended practice set.
          </p>
        )}
      </section>
      <section>
        <h2>Student profile</h2>
        <p>
          Guest work lasts in this tab until you switch profile. Open a named
          profile before practising to save one draft and up to 50 results in
          this browser. Anyone using this browser can open a local profile by
          name.
        </p>
        <label>
          <span>Student nickname</span>
          <input
            maxLength={30}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
        </label>
        <button
          type="button"
          onClick={() => {
            open(input.trim())
            setConfirm(false)
          }}
          disabled={!input.trim()}
        >
          Create or open profile
        </button>
        {name !== guest && <Backup key={name} student={student} />}
        {name !== guest && (
          <>
            <button
              type="button"
              onClick={() => {
                open(guest)
                setInput('')
                setConfirm(false)
              }}
            >
              Return to guest
            </button>
            {confirm ? (
              <div className="toolbar">
                <button
                  type="button"
                  onClick={() => {
                    student.clear()
                    setConfirm(false)
                  }}
                >
                  Delete my local history
                </button>
                <button type="button" onClick={() => setConfirm(false)}>
                  Keep history
                </button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirm(true)}>
                Remove local profile
              </button>
            )}
          </>
        )}
      </section>
    </div>
  )
}
