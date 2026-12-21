import { useState } from 'react'
import { clock, startExam } from '../engine/exam'
import { difficulties, freshSeed, type Level } from '../engine/practice'
import {
  coaching,
  freshDrill,
  recommendations,
  sum,
  type Round,
} from '../engine/revision'
import type { Topic } from '../engine/exchange'
import type { useNotebook } from './useNotebook'
import './plan.css'

type Props = {
  session: ReturnType<typeof useNotebook>
  openExam: () => void
  ur: boolean
}
function Recent({ history }: { readonly history: Round[] }) {
  if (!history.length)
    return <p>Submit a paper or a single drill to see your scores here.</p>
  return (
    <ol className="rounds">
      {[...history].reverse().map((round, i) => {
        const { percent, total, correct } = sum(round.marks)
        const when = new Date(round.ended)
        const name =
          round.marks.length === 1
            ? round.marks[0].title
            : round.marks.length + ' sections'
        return (
          <li key={round.ended + '-' + (history.length - i)}>
            <div>
              <strong>{name}</strong>
              <small>
                <time dateTime={when.toISOString()}>
                  {when.toLocaleDateString(undefined, {
                    day: 'numeric',
                    month: 'short',
                  })}
                </time>{' '}
                · {clock(round.duration)}
              </small>
            </div>
            <div>
              <b>
                {correct}/{total}
              </b>
              <small>{percent}%</small>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
function reason(skill: ReturnType<typeof recommendations>['next']) {
  if (skill.wrong)
    return (
      skill.wrong +
      ' incorrect out of ' +
      (skill.total - skill.blank) +
      ' attempted fields. Revisit this topic first.'
    )
  if (!skill.seen) return 'Try this topic to give your plan a starting score.'
  if (skill.blank)
    return 'Some fields were left blank. Try finishing this section.'
  return 'All recent answers were correct. Try a harder graph.'
}
export function Plan({ session, openExam, ur }: Readonly<Props>) {
  const { history, running, setAttempt, attempt } = session
  const { next, skills } = recommendations(history)
  const [level, setLevel] = useState<Level>('Medium')
  const [focus, setFocus] = useState<Topic>(next.title)
  const target = skills.find((s) => s.title === focus)!
  function drill() {
    if (running) return
    const { paper, code } = freshDrill(focus, level, freshSeed())
    setAttempt(startExam(paper, code, 0, Date.now()))
    openExam()
  }
  const summary = sum(history.flatMap((r) => r.marks))
  return (
    <div className="study-plan">
      <div className="exam-head">
        <div>
          <p className="eyebrow">Study plan / {history.length} submissions</p>
          <h1>{ur ? 'Aaj ki practice' : 'What to practise next'}</h1>
        </div>
        <button type="button" onClick={openExam}>
          {running
            ? 'Resume exam'
            : attempt
              ? 'View latest review'
              : 'Take a full exam'}{' '}
          →
        </button>
      </div>
      <div className="plan-layout">
        <section className="focus-card">
          <div className="row">
            <span className="kicker">
              {focus === next.title ? 'Recommended' : 'Selected topic'}
            </span>
            <span>01 section</span>
          </div>
          <h2>{focus}</h2>
          <p>
            {focus === next.title
              ? reason(next)
              : 'Practise this section on a fresh graph.'}
          </p>
          <div className="plan-tip">
            <b>{ur ? 'Yaad rakhein' : 'Before you start'}</b>
            <p>{coaching[focus][ur ? 1 : 0]}</p>
          </div>
          <div className="drill-controls">
            <label>
              <span>Graph difficulty</span>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as Level)}
              >
                {difficulties.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <button type="button" disabled={running} onClick={drill}>
              {ur ? 'Practice shuru karein' : 'Start focused drill'} →
            </button>
          </div>
          {running && <p>Finish your open exam before starting a drill.</p>}
          {!running && attempt && (
            <small>
              Starting a drill replaces the current review. Your score stays in
              the plan.
            </small>
          )}
        </section>
        <section className="topic-scores">
          <div className="row">
            <h2>Topic scores</h2>
            <small>Last 3 per topic</small>
          </div>
          <small>
            Choose a topic to change the drill. Scores include blanks.
            Recommendations prioritise incorrect attempts.
          </small>
          <div>
            {skills.map((s) => (
              <button
                key={s.title}
                type="button"
                className="topic-choice"
                aria-pressed={focus === s.title}
                onClick={() => setFocus(s.title)}
              >
                <span className="topic-title">{s.title}</span>
                <span className="score-bar">
                  <span style={{ width: s.percent + '%' }} />
                </span>
                <span>{s.rounds ? s.correct + ' / ' + s.total : 'New'}</span>
              </button>
            ))}
          </div>
          <small>
            {target.title} · {target.correct} correct · {target.wrong} incorrect
            · {target.blank} blank
          </small>
        </section>
      </div>
      <section className="recent-study">
        <div className="row">
          <h2>Recent results</h2>
          {history.length > 0 && (
            <b>
              {summary.correct} / {summary.total} marks · {summary.percent}%
            </b>
          )}
        </div>
        <Recent history={history} />
      </section>
    </div>
  )
}
