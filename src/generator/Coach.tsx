import { useState } from 'react'
import type { Problem } from './model'

type Assistant = {
  availability: () => Promise<string>
  create: () => Promise<{
    prompt: (text: string) => Promise<string>
    destroy: () => void
  }>
}
export function Coach({
  question,
  answers,
}: {
  readonly question: Problem
  readonly answers: string[]
}) {
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const index = question.fields.findIndex((f, i) => !f.check(answers[i]))
  const field = question.fields[Math.max(index, 0)]
  async function explain() {
    setBusy(true)
    try {
      const api = (
        globalThis as typeof globalThis & { LanguageModel?: Assistant }
      ).LanguageModel
      if (!api || (await api.availability()) !== 'available') {
        setNote(
          'No ready on-device model was found. Review the checked steps below.',
        )
        return
      }
      const session = await api.create()
      try {
        const facts = [
          question.title,
          question.prompt,
          ...question.data,
          field.label,
          field.example,
          field.why,
          ...question.steps,
        ].join('\n')
        const explanation = await session.prompt(
          'Explain this verified algorithm solution in at most three short sentences in English. Focus on the named field. Do not change the answer.\n' +
            facts,
        )
        setNote(
          'AI explanation · Check it against the worked steps. ' + explanation,
        )
      } finally {
        session.destroy()
      }
    } catch {
      setNote('Explanation unavailable. The worked steps are still available.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="coach">
      <b>
        {index < 0 ? 'Review the method' : 'Review first'} · {field.label}
      </b>
      <p>{field.why}</p>
      <button type="button" disabled={busy} onClick={explain}>
        {busy ? 'Explaining…' : 'Explain with on-device AI'}
      </button>
      <p role="status">
        {note ||
          'Optional. Requires a browser with a ready local model. No student answers are sent to the model.'}
      </p>
    </div>
  )
}
