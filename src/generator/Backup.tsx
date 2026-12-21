import { useState } from 'react'
import { parseBook } from './study'
import type { Learner } from './Learner'

export function Backup({ student }: { readonly student: Learner }) {
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState('')
  async function run() {
    setBusy(true)
    try {
      const r = await fetch(
        '/api/book?profile=' + encodeURIComponent(student.name),
        {
          method: action,
          headers: { 'X-TraceLab': '1', 'Content-Type': 'application/json' },
          body: action === 'PUT' ? JSON.stringify(student.book) : undefined,
        },
      )
      const result = await r.json()
      if (!r.ok)
        throw new Error(result.error || 'Could not access your account.')
      if (action === 'GET') student.save(parseBook(result.book))
      setMessage('Account operation completed.')
    } catch (e) {
      setMessage(
        e instanceof SyntaxError
          ? 'Account backup requires the hosted version.'
          : (e as Error).message,
      )
    } finally {
      setBusy(false)
      setAction('')
    }
  }
  if (
    !(import.meta as ImportMeta & { env: { VITE_TRACELAB_HOSTED?: string } })
      .env.VITE_TRACELAB_HOSTED
  )
    return null
  return (
    <div>
      <p>
        Optional account backup for {student.name}. Includes the draft and
        recent marks. Use this nickname on another device to restore it.
      </p>
      <div className="toolbar">
        {action ? (
          <>
            <b>
              {
                {
                  PUT: 'Replace the account copy?',
                  GET: 'Replace this local profile?',
                  DELETE: 'Delete your account copy?',
                }[action]
              }
            </b>
            <button type="button" disabled={busy} onClick={run}>
              Confirm {student.name}
            </button>
            <button type="button" disabled={busy} onClick={() => setAction('')}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setAction('PUT')}>
              Back up to account
            </button>
            <button type="button" onClick={() => setAction('GET')}>
              Restore backup
            </button>
            <button type="button" onClick={() => setAction('DELETE')}>
              Delete backup
            </button>
          </>
        )}
      </div>
      <p role="status">{message}</p>
    </div>
  )
}
