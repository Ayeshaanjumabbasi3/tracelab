import { useEffect, useState } from 'react'
import { type Attempt, type Change } from '../engine/exam'
import {
  type Notebook,
  changeBook,
  decodeBook,
  encodeBook,
  storageKey,
} from '../engine/notebook'

type State = { book: Notebook; remember: boolean; message: string }
const empty: State = { book: { history: [] }, remember: false, message: '' }
function initial(): State {
  let saved
  try {
    saved = localStorage.getItem(storageKey)
  } catch {
    return empty
  }
  if (!saved) return empty
  try {
    return { book: decodeBook(saved, Date.now()), remember: true, message: '' }
  } catch {
    return {
      ...empty,
      message:
        'The saved exam could not be read. It has not been overwritten. Clear study data or enable saving to replace it.',
    }
  }
}
function removeSaved() {
  try {
    localStorage.removeItem(storageKey)
    return ''
  } catch {
    return 'Could not remove the previous save. Check your browser storage settings.'
  }
}
export function useNotebook() {
  const [state, setState] = useState(initial)
  const { book, remember, message } = state
  const { attempt, history } = book
  const running = attempt?.ended === null
  function send(event: Change) {
    const now = Date.now()
    setState((s) => ({ ...s, book: changeBook(s.book, event, now) }))
  }
  useEffect(() => {
    if (!running) return
    const tick = () => send({ type: 'tick' })
    const timer = globalThis.setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      globalThis.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])
  // The deadline is absolute. A clock tick without an edit needs no disk write.
  useEffect(() => {
    if (!remember) return
    try {
      localStorage.setItem(storageKey, encodeBook(book))
    } catch {
      const warning = removeSaved()
      setState((s) => ({
        ...s,
        remember: false,
        message:
          'Could not save changes. This attempt is in memory only. ' + warning,
      }))
    }
  }, [
    remember,
    history,
    attempt?.started,
    attempt?.paper,
    attempt?.index,
    attempt?.flags,
    attempt?.answers,
    attempt?.ended,
  ])
  function setAttempt(next?: Attempt) {
    setState((s) => ({
      ...s,
      book: { history: s.book.history, attempt: next },
    }))
  }
  function toggle(enabled: boolean) {
    const notice = enabled ? '' : removeSaved()
    setState((s) => ({ ...s, remember: enabled, message: notice }))
  }
  function clear() {
    setState({ ...empty, message: removeSaved() })
  }
  return {
    attempt,
    history,
    remember,
    message,
    running,
    send,
    toggle,
    clear,
    setAttempt,
  }
}
