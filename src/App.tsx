import { useEffect, useState } from 'react'
import { check, parseAttempt, type Reason } from './engine/bfs'
import { exercises } from './engine/exercises'
import './styles.css'

const sample = 'A B D C E F'
export default function App() {
  const [index, setIndex] = useState(0)
  const graph = exercises[index]
  const [start, setStart] = useState(graph.start)
  const [moves, setMoves] = useState<string[]>([])
  const [input, setInput] = useState(sample)
  const [ur, setUr] = useState(false)
  const [blind, setBlind] = useState(false)
  const [hint, setHint] = useState(false)
  const [blank, setBlank] = useState(false)
  const t = (en: string, roman: string) => (ur ? roman : en)
  useEffect(() => {
    document.documentElement.lang = ur ? 'ur-Latn' : 'en'
  }, [ur])
  const { visits, queues, failure } = check(graph, start, moves)
  const waiting = queues.at(-1)!
  const front = waiting[0]
  const complete = waiting.length === 0
  const hidden = blind && !hint && !complete
  const labels = Object.keys(graph.positions)
  function attempt(next: string[]) {
    setMoves(next)
    setHint(false)
    setBlank(false)
  }
  function reset(i: number, first: string) {
    setIndex(i)
    setStart(first)
    attempt([])
    setInput(i === 0 && first === 'A' ? sample : '')
  }
  function pick(node: string) {
    const next = [...visits, node]
    setInput(next.join(' '))
    attempt(next)
  }
  const wrong = failure?.node
  const reasons: Record<Reason, string> = {
    early: t(
      `${wrong} joined the queue after ${front}. Visit ${front} first.`,
      `${wrong} queue mein ${front} ke baad aayi thi. Pehle ${front} ko visit karein.`,
    ),
    unseen: t(
      `${wrong} has not entered the queue yet.`,
      `${wrong} abhi queue mein nahi aayi.`,
    ),
    extra: t(
      `The queue was empty before ${wrong}. Stop at step ${visits.length}.`,
      `${wrong} se pehle queue khaali thi. Step ${visits.length} par ruk jaayein.`,
    ),
    repeat: t(
      `${wrong} has already been visited. Each node gets one turn.`,
      `${wrong} ko pehle hi visit kar chukay hain. Har node ki aik baari hai.`,
    ),
    unknown: t(
      `There is no node “${wrong}” on this graph.`,
      `Is graph mein “${wrong}” naam ki node nahi hai.`,
    ),
  }
  let heading = t('Choose your first node', 'Pehli node chunein')
  let message = t(
    `Start with ${start}, or check the answer above.`,
    `${start} se shuru karein ya upar jawab check karein.`,
  )
  if (visits.length) {
    heading = t('Correct so far', 'Ab tak sahi hai')
    message = t(
      'Continue with the oldest node waiting in the queue.',
      'Ab queue mein sab se pehle aane wali node chunein.',
    )
  }
  if (complete) {
    heading = t('Traversal complete', 'Traversal mukammal')
    message = t(
      `You reached all ${visits.length} reachable nodes.`,
      `Aap ne saari ${visits.length} reachable nodes visit kar li hain.`,
    )
    if (visits.length < labels.length)
      message = t(
        'The remaining nodes have no path from your start. Stop here.',
        'Baqi nodes tak koi raasta nahi. Yahin ruk jaayein.',
      )
  }
  if (failure) {
    heading = t('Check step ', 'Step dobara dekhein · ') + (visits.length + 1)
    message = reasons[failure.reason]
  }
  if (hint && !complete) {
    heading = t('Read from the front', 'Front se dekhein')
    message = t(
      `${front} has been waiting longest. Select ${front} next.`,
      `Sab se pehle ${front} queue mein aayi thi. Ab ${front} chunein.`,
    )
  }
  const states = ['visited', 'queued', 'unseen']
  const names = [
    t('Visited', 'Visit ho gayi'),
    t('Queued', 'Queue mein'),
    t('Unseen', 'Abhi baqi'),
  ]
  function chips(values: string[]) {
    return (
      <div className="chips">
        {values.length ? (
          values.map((n) => <span key={n}>{n}</span>)
        ) : (
          <small>{t('Empty', 'Khaali')}</small>
        )}
      </div>
    )
  }
  return (
    <>
      <header>
        <div className="wrap nav">
          <div className="brand">
            <img width="36" height="36" src="/mark.svg" alt="" /> TraceLab
          </div>
          <button onClick={() => setUr(!ur)}>
            {ur ? 'English' : 'Roman Urdu'}
          </button>
        </div>
      </header>
      <main className="wrap">
        <p className="eyebrow">
          {t('Graph practice', 'Graph ki practice')} &nbsp; / &nbsp; BFS
        </p>
        <h1>{t('Which node comes next?', 'Ab kaunsi node aayegi?')}</h1>
        <p className="intro">
          {t(
            'Visit the front of the queue. Add unseen neighbours alphabetically. Stop when the queue is empty.',
            'Queue ki pehli node visit karein. Naye neighbours A se Z tak daalein. Khaali queue par ruk jaayein.',
          )}
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const nodes = parseAttempt(input)
            if (nodes.length) attempt(nodes)
            else setBlank(true)
          }}
        >
          <label htmlFor="answer">
            {t('Check a full attempt', 'Poora jawab check karein')}
            <small>
              {t(
                'Separate letters with spaces or commas.',
                'Huroof ke darmiyan space ya comma lagayein.',
              )}
            </small>
          </label>
          <input
            id="answer"
            maxLength={80}
            value={input}
            onChange={(e) => {
              setInput(e.target.value)
              setBlank(false)
            }}
            placeholder={t('Your visit order', 'Apna jawab')}
            autoComplete="off"
          />
          <button type="submit" className="primary">
            {t('Check my trace', 'Check karein')}
          </button>
          {blank && (
            <span role="alert">
              {t('Enter at least one node.', 'Kam az kam aik node likhein.')}
            </span>
          )}
        </form>
        <div className="panels">
          <section aria-label={t('Graph', 'Graph')}>
            <div className="row controls">
              <select
                aria-label={t('Exercise', 'Sawaal')}
                value={index}
                onChange={(e) => {
                  const i = Number(e.target.value)
                  reset(i, exercises[i].start)
                }}
              >
                {exercises.map((g, i) => (
                  <option key={i} value={i}>
                    0{i + 1} · {t(g.name, g.ur)}
                  </option>
                ))}
              </select>
              <label>
                {t('Start', 'Shuru')}{' '}
                <select
                  aria-label={t('Start', 'Shuru')}
                  value={start}
                  onChange={(e) => reset(index, e.target.value)}
                >
                  {labels.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="graph">
              <svg aria-hidden="true" width="100%" height="100%">
                {graph.edges.map((edge) => {
                  const [a, b] = edge.split('').map((n) => graph.positions[n])
                  return (
                    <line
                      key={edge}
                      x1={a[0] + '%'}
                      y1={a[1] + '%'}
                      x2={b[0] + '%'}
                      y2={b[1] + '%'}
                      stroke="#88a5a0"
                      strokeWidth="2.5"
                    />
                  )
                })}
              </svg>
              {labels.map((n) => {
                const [x, y] = graph.positions[n]
                const k = visits.includes(n)
                  ? 0
                  : !hidden && waiting.includes(n)
                    ? 1
                    : 2
                return (
                  <button
                    key={n}
                    className={
                      'node ' +
                      states[k] +
                      (wrong === n && !hint ? ' wrong' : '')
                    }
                    style={{ left: x + '%', top: y + '%' }}
                    aria-label={n + ' · ' + names[k]}
                    disabled={complete}
                    onClick={() => pick(n)}
                  >
                    {n}
                  </button>
                )
              })}
            </div>
            <div className="legend">
              {states.map(
                (s, i) =>
                  (i !== 1 || !hidden) && (
                    <span key={s}>
                      <i className={s} />
                      {names[i]}
                    </span>
                  ),
              )}
            </div>
          </section>
          <section className="trace">
            <div className="row">
              <h2>{t('Your trace', 'Aap ka jawab')}</h2>
              <label>
                <input
                  type="checkbox"
                  checked={blind}
                  onChange={() => {
                    setBlind(!blind)
                    setHint(false)
                  }}
                />
                {t('Hide queue', 'Queue chupayein')}
              </label>
            </div>
            <div className="queue">
              <small>
                {t('Queue   ·   front → back', 'Queue   ·   pehle → aakhir')}
              </small>
              {hidden ? (
                <p>{t('Hidden during practice', 'Queue chhupi hui hai')}</p>
              ) : (
                chips(waiting)
              )}
            </div>
            <div>
              <small>{t('Visit order', 'Visit ki tarteeb')}</small>
              {chips(visits)}
            </div>
            <div
              role="status"
              aria-live="polite"
              className={'notice ' + (failure && !hint ? 'error' : '')}
            >
              <strong>{heading}</strong>
              <p>{message}</p>
            </div>
            <div className="actions">
              {!complete ? (
                <button className="primary" onClick={() => setHint(true)}>
                  {t('Hint', 'Ishara')}
                </button>
              ) : (
                <button
                  className="primary"
                  onClick={() => {
                    const i = (index + 1) % exercises.length
                    reset(i, exercises[i].start)
                  }}
                >
                  {t('Next graph', 'Agla graph')}
                </button>
              )}
              <button
                disabled={!moves.length}
                onClick={() => {
                  const next = failure ? visits : visits.slice(0, -1)
                  attempt(next)
                  setInput(next.join(' '))
                }}
              >
                {t('Undo', 'Wapas')}
              </button>
              <button
                onClick={() => {
                  attempt([])
                  setInput('')
                }}
              >
                {t('Restart', 'Dobara')}
              </button>
            </div>
          </section>
        </div>
        <details>
          <summary>
            {t(
              'Step history and graph edges',
              'Pichlay steps aur graph ke edges',
            )}
          </summary>
          <p>{graph.edges.map(([a, b]) => a + '–' + b).join('  ·  ')}</p>
          <ol>
            {visits.map((n, i) => (
              <li key={n}>
                {n} {!hidden && ' → [' + queues[i + 1].join(', ') + ']'}
              </li>
            ))}
          </ol>
        </details>
      </main>
    </>
  )
}
