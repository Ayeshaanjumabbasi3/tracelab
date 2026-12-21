import { useRef, useState } from 'react'
import {
  topics,
  coaching,
  decode,
  difficulties,
  freshSeed,
  focusFor,
  type Challenge,
  type Level,
  type Topic,
} from './engine/practice'
import type { Rules } from './engine/traverse'
type Algorithm = Rules['algorithm']
type Entry = {
  topic: Topic
  result: 'miss' | 'assisted' | 'independent'
  algorithm: Algorithm
}
const key = 'tracelab.practice.v1'
function saved() {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (Array.isArray(data))
      return data
        .filter(
          (x) =>
            x &&
            topics.includes(x.topic) &&
            ['BFS', 'DFS'].includes(x.algorithm) &&
            ['miss', 'assisted', 'independent'].includes(x.result),
        )
        .slice(-50) as Entry[]
  } catch {
    /* In-memory practice also works without storage. */
  }
  return null
}
export function useProgress() {
  const [history, setHistory] = useState(() => saved() ?? [])
  const [remember, setRemember] = useState(() => saved() !== null)
  const [storageError, setStorageError] = useState(false)
  const counted = useRef(false)
  const helped = useRef(false)
  function reset() {
    counted.current = false
    helped.current = false
  }
  function persist(next: Entry[], keep: boolean) {
    setHistory(next)
    setRemember(keep)
    try {
      if (keep) localStorage.setItem(key, JSON.stringify(next))
      else localStorage.removeItem(key)
      setStorageError(false)
    } catch {
      setRemember(false)
      setStorageError(true)
    }
  }
  function record(algorithm: Algorithm, reason?: string, topic?: Topic) {
    if (counted.current) return
    counted.current = true
    const solved = helped.current ? 'assisted' : 'independent'
    const entry: Entry = {
      algorithm,
      topic: reason
        ? focusFor(reason, algorithm)
        : (topic ?? focusFor('', algorithm)),
      result: reason ? 'miss' : solved,
    }
    const next = [...history, entry].slice(-50)
    if (remember) persist(next, true)
    else setHistory(next)
  }
  return {
    history,
    remember,
    persist,
    reset,
    record,
    storageError,
    assisted: () => {
      helped.current = true
    },
  }
}
export function Practice({
  algorithm,
  start,
  progress,
  ur,
}: Readonly<{
  algorithm: Algorithm
  start: (c: Challenge) => void
  progress: ReturnType<typeof useProgress>
  ur: boolean
}>) {
  const t = (a: string, b: string) => (ur ? b : a)
  const { history, remember, persist, storageError } = progress
  const [level, setLevel] = useState<Level>('Medium')
  const [method, setMethod] = useState(algorithm)
  const [topic, setTopic] = useState<Topic>(focusFor('', algorithm))
  const [value, setValue] = useState('')
  const [error, setError] = useState(false)
  const misses = history.filter((e) => e.result === 'miss')
  const weak = topics
    .map((v) => ({ topic: v, mistakes: misses.filter((x) => x.topic === v) }))
    .sort((a, b) => b.mistakes.length - a.mistakes.length)[0]
  const latest = weak.mistakes.at(-1)
  const today = new Date()
  const daily =
    today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
  return (
    <div className="importgrid">
      <section>
        <h2>{t('Build a practice round', 'Naya sawaal banayein')}</h2>
        <div className="settings">
          <label>
            <span>Search</span>
            <select
              value={method}
              onChange={(e) => {
                const algo = e.target.value as Algorithm
                setMethod(algo)
                setTopic(focusFor('', algo))
              }}
            >
              <option>BFS</option>
              <option>DFS</option>
            </select>
          </label>
          <label>
            <span>Difficulty</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as Level)}
            >
              {difficulties.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Practise</span>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value as Topic)}
            >
              {topics
                .filter(
                  (k) =>
                    k !== (method === 'DFS' ? 'Queue order' : 'Backtracking'),
                )
                .map((k) => (
                  <option key={k}>{k}</option>
                ))}
            </select>
          </label>
        </div>
        <small>
          Easy · 5–6 nodes. Medium · 8–9 nodes with cycles. Hard · 11–12 nodes
          with directed edges.
        </small>
        <div className="notice">{coaching[topic][ur ? 1 : 0]}</div>
        <div className="toolbar">
          <button
            type="button"
            className="primary"
            onClick={() =>
              start({ algorithm: method, level, topic, seed: freshSeed() })
            }
          >
            {t('Generate graph', 'Naya graph')}
          </button>
          <button
            type="button"
            onClick={() =>
              start({
                algorithm: daily % 2 ? 'DFS' : 'BFS',
                level: 'Medium',
                topic: 'Cycles',
                seed: daily,
              })
            }
          >
            {t('Daily challenge', 'Aaj ka sawaal')}
          </button>
        </div>
        <label className="column">
          <span>Practice code</span>
          <input
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              setError(false)
            }}
            placeholder="DFS-Medium-Cycles-42"
          />
        </label>
        <button
          type="button"
          disabled={!value.trim()}
          onClick={() => {
            try {
              start(decode(value))
            } catch {
              setError(true)
            }
          }}
        >
          Open code
        </button>
        {error && (
          <p role="alert">
            Check the full practice code, including the number.
          </p>
        )}
      </section>
      <section>
        <h2>{t('Recent practice', 'Pichli practice')}</h2>
        <div className="scoreline">
          {(['independent', 'assisted', 'miss'] as const).map((result, i) => (
            <div key={result}>
              <strong>
                {history.filter((x) => x.result === result).length}
              </strong>
              <small>
                {['Solved directly', 'Used help', 'First mistake'][i]}
              </small>
            </div>
          ))}
        </div>
        <small>
          The last 50 visit-order rounds count once, at the first mistake or
          completion. Hints, comparisons and solution reveals count as help. A
          restart starts a new round.
        </small>
        {latest ? (
          <div className="notice">
            <b>
              {t('Review', 'Dobara dekhein')} · {weak.topic}
            </b>
            <p>{coaching[weak.topic][ur ? 1 : 0]}</p>
            <button
              type="button"
              onClick={() =>
                start({
                  algorithm: latest.algorithm,
                  level,
                  topic: weak.topic,
                  seed: freshSeed(),
                })
              }
            >
              Practise this skill
            </button>
          </div>
        ) : (
          <p>
            {t(
              'Finish a trace to get feedback here.',
              'Pehle aik trace hal karein.',
            )}
          </p>
        )}
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={() => persist(history, !remember)}
          />
          <span>Remember scores on this device</span>
        </label>
        <small>
          Only the search, skill and outcome are saved. Turning this off removes
          stored scores.
        </small>
        {storageError && (
          <p role="alert">
            Storage unavailable. Check browser settings to remove previously
            saved data.
          </p>
        )}
        <button
          type="button"
          onClick={() => persist([], false)}
          disabled={!history.length && !remember}
        >
          Clear history
        </button>
      </section>
    </div>
  )
}
