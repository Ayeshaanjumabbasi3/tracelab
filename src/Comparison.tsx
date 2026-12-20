import { useEffect, useState, useMemo } from 'react'
import { Diagram } from './Diagram'
import { traverse, type Rules } from './engine/traverse'
import type { Graph } from './engine/graph'
import type { Exercise } from './engine/exercises'
type Props = {
  graph: Graph
  rules: Rules
  positions?: Exercise['positions']
  ur: boolean
  close: () => void
}
export function Comparison({ graph, rules, positions, ur, close }: Props) {
  const t = (a: string, b: string) => (ur ? b : a)
  const [step, seek] = useState(0)
  const [speed, setSpeed] = useState(1000)
  const [playing, play] = useState(false)
  const runs = useMemo(
    () =>
      (['BFS', 'DFS'] as const).map((algorithm) =>
        traverse(graph, { ...rules, algorithm }, [], true),
      ),
    [graph, rules],
  )
  const length = Math.max(...runs.map((r) => r.visits.length))
  const diff = Array.from({ length }, (_, i) => i).find(
    (i) => runs[0].visits[i] !== runs[1].visits[i],
  )
  useEffect(() => {
    if (!playing) return
    if (step >= length) {
      play(false)
      return
    }
    const timer = window.setTimeout(() => seek(step + 1), speed)
    return () => window.clearTimeout(timer)
  }, [playing, step, speed, length])
  function go(i: number) {
    play(false)
    seek(i)
  }
  return (
    <div className="comparison">
      <div className="row">
        <h2>{t('Same graph, two searches', 'Aik graph, do tareeqay')}</h2>
        <button type="button" onClick={close}>
          {t('Back to practice', 'Wapas')}
        </button>
      </div>
      <p>
        {t('Start', 'Shuru')} {rules.start} ·{' '}
        {rules.order === 'any' ? 'One valid tie order' : rules.order} ·{' '}
        {rules.scope === 'target' ? 'Target ' + rules.target : rules.scope}
      </p>
      <div className="toolbar playback">
        <button type="button" disabled={!step} onClick={() => go(step - 1)}>
          {t('Previous', 'Peechay')}
        </button>
        <button
          type="button"
          className="primary"
          onClick={() => {
            if (step === length) seek(0)
            play(!playing)
          }}
        >
          {playing
            ? t('Pause', 'Rokein')
            : step === length
              ? t('Replay', 'Dobara')
              : t('Play', 'Chalayein')}
        </button>
        <button
          type="button"
          disabled={step === length}
          onClick={() => go(step + 1)}
        >
          {t('Next step', 'Agla step')}
        </button>
        <input
          type="range"
          min={0}
          max={length}
          value={step}
          aria-label="Playback step"
          onChange={(e) => go(+e.target.value)}
        />
        <strong>
          {step} / {length}
        </strong>
        <select
          aria-label="Speed"
          value={speed}
          onChange={(e) => setSpeed(+e.target.value)}
        >
          <option value="2000">0.5×</option>
          <option value="1000">1×</option>
          <option value="500">2×</option>
        </select>
      </div>
      <div className="contrast">
        {diff === undefined ? (
          t(
            'Both searches visit the same nodes in the same order. Compare the queue and stack.',
            'Tarteeb aik jaisi hai. Queue aur stack dekhein.',
          )
        ) : (
          <>
            <span>
              {t('First difference at step ', 'Pehla farq step ')}
              {diff + 1} · BFS {runs[0].visits[diff] ?? '–'} / DFS{' '}
              {runs[1].visits[diff] ?? '–'}
            </span>
            <button type="button" onClick={() => go(diff + 1)}>
              {t('Jump to difference', 'Farq dekhein')}
            </button>
          </>
        )}
      </div>
      <div className="twins">
        {runs.map((run, i) => {
          const visited = run.visits.slice(0, step),
            current = visited.at(-1),
            frame = run.frames[visited.length],
            before = run.frames[visited.length - 1]
          const segment = i
            ? frame.finished.slice(before?.finished.length ?? 0)
            : frame.frontier.filter((v) => !before?.frontier.includes(v))
          return (
            <section key={i ? 'DFS' : 'BFS'}>
              <div className="row">
                <h2>{i ? 'DFS' : 'BFS'}</h2>
                <b>
                  {step > run.visits.length
                    ? t('Stopped', 'Mukammal')
                    : current
                      ? t('Visited ', 'Visit ') + current
                      : t('Ready', 'Tayyar')}
                </b>
              </div>
              <Diagram
                graph={graph}
                positions={positions}
                disabled
                pick={() => undefined}
                state={(n) => {
                  const kind =
                    n === current
                      ? 'current'
                      : frame.frontier.includes(n)
                        ? 'queued'
                        : visited.includes(n)
                          ? 'visited'
                          : 'unseen'
                  return [kind, kind]
                }}
              />
              <div className="notice">
                <strong>
                  {i ? 'Stack ↑' : 'Queue →'} &nbsp;{' '}
                  {frame.frontier.join(' · ') || '∅'}
                </strong>
                <p>
                  {i
                    ? t('Returned from ', 'Wapas ')
                    : t('Enqueued ', 'Queue mein ')}
                  {segment.join(', ') || '–'}
                </p>
              </div>
              <small>
                {t('Visit order', 'Tarteeb')} · {visited.join(' → ') || '–'}
              </small>
              <p>
                {i
                  ? t(
                      'DFS follows one branch until it has to return.',
                      'DFS aik branch poori kar ke wapas aati hai.',
                    )
                  : t(
                      'BFS takes the oldest waiting node before its new neighbours.',
                      'BFS pehle purani waiting node ko leti hai.',
                    )}
              </p>
            </section>
          )
        })}
      </div>
    </div>
  )
}
