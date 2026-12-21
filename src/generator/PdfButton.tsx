import { useState } from 'react'
import type { Worksheet } from './model'
import type { Paper } from '../engine/paper'

export function examSheet(paper: Paper, minutes: number): Worksheet {
  const { graph: g, rules: r } = paper
  const order = {
    asc: 'Ascending',
    desc: 'Descending',
    listed: 'Input order',
    any: 'Ascending',
  }[r.order]
  const reference = [
    'Start: ' +
      r.start +
      '   /   ' +
      order +
      '   /   ' +
      (g.directed ? 'Directed' : 'Undirected') +
      '   /   Use - for an empty answer.',
    'Adjacency list in vertex order',
    ...g.labels.map(
      (v) => v + '  ->  ' + (g.adjacent.get(v)!.join('  ') || 'empty'),
    ),
  ]
  return {
    title: 'Graph traversal exam',
    subtitle:
      (minutes ? minutes + ' minutes' : 'Untimed') +
      '  /  ' +
      paper.questions.length +
      ' sections  /  ' +
      paper.questions.reduce((s, q) => s + q.fields.length, 0) +
      ' marks',
    graph: {
      nodes: g.labels,
      edges: g.edges.map(([a, b]) => ({ a, b })),
      directed: g.directed,
    },
    reference,
    questions: paper.questions.map((q) => ({ ...q, data: [], steps: [] })),
  }
}
export function PdfButton({
  sheet,
  solutions = false,
}: {
  readonly sheet: Worksheet
  readonly solutions?: boolean
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  async function save() {
    setBusy(true)
    setError(false)
    try {
      const { pdfBytes } = await import('./pdf')
      const bytes = await pdfBytes(sheet, solutions)
      const url = URL.createObjectURL(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.download = solutions
        ? 'TraceLab-solutions.pdf'
        : 'TraceLab-questions.pdf'
      link.click()
      globalThis.setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch {
      setError(true)
    } finally {
      setBusy(false)
    }
  }
  const label = solutions ? 'Download solutions PDF' : 'Download PDF'
  return (
    <>
      <button type="button" className="primary" disabled={busy} onClick={save}>
        {busy ? 'Preparing PDF…' : label}
      </button>
      {error && (
        <small role="alert">
          Could not create the PDF. Try again after reopening the app.
        </small>
      )}
    </>
  )
}
