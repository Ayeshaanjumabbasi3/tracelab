import { useState } from 'react'
import { buildPaper, readCode, code } from './build'
import { PdfButton } from './PdfButton'
import { download, submission, totals } from './study'

type Row = ReturnType<typeof submission>
export function Teacher() {
  const [input, setInput] = useState('')
  const [paper, setPaper] = useState<ReturnType<typeof buildPaper>>()
  const [results, setResults] = useState<Row[]>([])
  const [message, setMessage] = useState('')
  function load() {
    try {
      const spec = readCode(input)
      setInput(code(spec))
      setPaper(buildPaper(spec))
      setMessage('')
      setResults([])
    } catch {
      setMessage('Enter a paper code from the generator.')
    }
  }
  async function collect(files: FileList | null) {
    if (!files?.length) return
    try {
      if (files.length > 60) throw new Error('Select up to 60 files at once.')
      const batch: Row[] = []
      for (const f of Array.from(files)) {
        if (f.size > 600000) throw new Error('Submission exceeds 600 KB.')
        batch.push(submission(await f.text(), input))
      }
      const all = [...results, ...batch]
      if (new Set(all.map((r) => r.name)).size !== all.length)
        throw new Error(
          'Duplicate nicknames. Use distinct student names or clear results before importing again.',
        )
      setResults(all)
      setMessage('')
    } catch (e) {
      setMessage('No new files were added. ' + (e as Error).message)
    }
  }
  function report() {
    const header = [
      'Student',
      'Paper',
      'Marks',
      'Maximum',
      'Percent',
      ...results[0].scores.map((v, i) => 'Q' + (i + 1) + ' ' + v.title),
    ]
    const lines = results.map((r) => {
      const t = totals(r.scores)
      return [
        r.name,
        input,
        t.earned,
        t.max,
        t.percent,
        ...r.scores.map((v) => v.earned),
      ]
    })
    download(
      'TraceLab-class.csv',
      [header, ...lines].map((row) => row.join(',')).join('\r\n'),
      'text/csv',
    )
  }
  return (
    <section>
      <h2>Classroom assignment</h2>
      <p>
        Generate a paper, copy its code and paste it here. Share the code with
        students. Each student should use a different profile name, check their
        work and send you the submission file. This is for practice. Students
        can also open the marking key.
      </p>
      <label>
        <span>Assignment code</span>
        <input
          value={input}
          maxLength={48}
          disabled={!!paper}
          onChange={(e) => setInput(e.target.value)}
        />
      </label>
      {!paper ? (
        <button type="button" onClick={load}>
          Prepare assignment
        </button>
      ) : (
        <>
          <div className="toolbar">
            <PdfButton sheet={paper} />
            <PdfButton sheet={paper} solutions />
            <button
              type="button"
              onClick={() => {
                setResults([])
                setPaper(undefined)
                setMessage('')
              }}
            >
              Close assignment and clear results
            </button>
          </div>
          <details>
            <summary>Marking scheme · one mark per field</summary>
            {paper.questions.map((q, i) => (
              <p key={i + q.title}>
                Q{i + 1} {q.title} · {q.fields.length} marks ·{' '}
                {q.fields.map((f) => f.label).join(', ')}
              </p>
            ))}
          </details>
          <label>
            <span>Import student submissions (.json)</span>
            <input
              type="file"
              multiple
              accept=".json"
              onChange={(e) => {
                const files = e.target.files
                void collect(files)
                e.target.value = ''
              }}
            />
          </label>
          <p>
            Scores are recalculated from the answers. Results stay in this view
            until you leave. Download your report first.
          </p>
          {results.length > 0 && (
            <>
              <h2>
                {results.length} graded ·{' '}
                {Math.round(
                  results.reduce((s, r) => s + totals(r.scores).percent, 0) /
                    results.length,
                )}
                % class average
              </h2>
              <button type="button" onClick={report}>
                Download class CSV
              </button>
              {results.map((r) => (
                <details key={r.name}>
                  <summary>
                    {r.name} · {totals(r.scores).earned} /{' '}
                    {totals(r.scores).max}
                  </summary>
                  {r.scores.map((v, i) => (
                    <p key={v.title + i}>
                      Q{i + 1} {v.title} · {v.earned}/{v.max}
                    </p>
                  ))}
                </details>
              ))}
            </>
          )}
        </>
      )}
      {message && <p role="alert">{message}</p>}
    </section>
  )
}
