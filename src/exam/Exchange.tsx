import { PdfButton, examSheet } from '../generator/PdfButton'
import { useState } from 'react'
import { assignment, maxBytes, parseShared } from '../engine/exchange'
import type { Paper } from '../engine/paper'
import type { Attempt } from '../engine/exam'

export function Download({
  paper,
  minutes,
  solutions = false,
}: {
  readonly paper: Paper
  readonly minutes: number
  readonly solutions?: boolean
}) {
  function save() {
    const text = JSON.stringify(assignment(paper, minutes))
    const blob = new Blob([text], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'TraceLab-paper.json'
    link.click()
    globalThis.setTimeout(() => URL.revokeObjectURL(url), 10000)
  }
  return (
    <span className="toolbar download-options">
      <PdfButton sheet={examSheet(paper, minutes)} />
      <button type="button" onClick={save}>
        Share editable paper (.json)
      </button>
      {solutions && <PdfButton sheet={examSheet(paper, minutes)} solutions />}
    </span>
  )
}
export function ExportAttempt({ attempt: a }: { readonly attempt: Attempt }) {
  const minutes = a.deadline === null ? 0 : (a.deadline - a.started) / 60000
  return (
    <Download paper={a.paper} minutes={minutes} solutions={a.ended !== null} />
  )
}

export function OpenPaper({
  open,
}: {
  readonly open: (paper: ReturnType<typeof parseShared> | null) => void
}) {
  const [warning, setWarning] = useState('')
  const [reading, setReading] = useState(false)
  async function read(file?: File) {
    open(null)
    setWarning('')
    if (!file) return
    if (file.size > maxBytes) {
      setWarning('Choose a TraceLab JSON file under 128 KB.')
      return
    }
    setReading(true)
    try {
      open(parseShared(await file.text()))
    } catch {
      setWarning(
        'Cannot read this paper. Choose an unedited TraceLab question file (.json).',
      )
    } finally {
      setReading(false)
    }
  }
  return (
    <>
      <label>
        <span>Question file (.json)</span>
        <input
          type="file"
          accept=".json,application/json"
          disabled={reading}
          onChange={(e) => {
            void read(e.target.files?.[0])
          }}
        />
      </label>
      {warning && <p role="alert">{warning}</p>}
      <small>
        Choose the editable JSON file. PDFs are for reading or printing. Check
        the graph and time limit before you begin.
      </small>
    </>
  )
}
