import { useState } from 'react'
import type { useNotebook } from './useNotebook'
export function Storage({
  session,
  ur,
}: {
  readonly session: ReturnType<typeof useNotebook>
  readonly ur: boolean
}) {
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="keep-study">
      <div className="row">
        <label>
          <input
            type="checkbox"
            checked={session.remember}
            onChange={(e) => session.toggle(e.target.checked)}
          />
          <span>
            {ur
              ? 'Is device par test aur scores yaad rakhein'
              : 'Remember exam and scores on this device'}
          </span>
        </label>
        <button type="button" onClick={() => setConfirm(true)}>
          Clear study data
        </button>
      </div>
      {session.message && <p role="alert">{session.message}</p>}
      <small>
        {session.remember
          ? 'Saves the current paper, answers and 20 recent results in this browser. Turning this off removes the saved copy.'
          : 'Session only. Refreshing clears this exam and study plan.'}
      </small>
      {confirm && (
        <div className="exam-note">
          Delete the current exam and its study history from this browser?
          <div className="toolbar">
            <button
              type="button"
              onClick={() => {
                session.clear()
                setConfirm(false)
              }}
            >
              Delete exam and scores
            </button>
            <button type="button" onClick={() => setConfirm(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
