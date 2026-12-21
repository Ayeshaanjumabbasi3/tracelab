import { useState, useRef } from 'react'
import { interpret, type Draft } from './engine/prompt'
import { Diagram } from './Diagram'
import { readPage, recognize, inspectDiagram } from './reader'
import { traverse } from './engine/traverse'
import type { Circle } from './engine/detect'
import { tokens } from './engine/graph'

const sample =
  'Run DFS from A in ascending order on this undirected graph.\nEdges: A-B, A-C, B-D, C-D, D-E'
type Props = { apply: (draft: Draft) => void; close: () => void; ur: boolean }
export default function ImportQuestion({ apply, close, ur }: Readonly<Props>) {
  const t = (en: string, roman: string) => (ur ? roman : en)
  const [text, setText] = useState('')
  const [draft, setDraft] = useState<Draft>()
  const [error, setError] = useState('')
  const [file, setFile] = useState<File>()
  const [pages, setPages] = useState(0)
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState('')
  const [notice, setNotice] = useState('')
  const [points, setPoints] = useState<Circle[]>([])
  const [pairs, setPairs] = useState<[number, number][]>([])
  const [names, setNames] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const labels = tokens(names)
  function edit(value: string) {
    setText(value)
    setDraft(undefined)
    setError('')
  }
  function mark(nodes: Circle[], edges: [number, number][]) {
    setPoints(nodes)
    setPairs(edges)
    setNames(
      nodes
        .map((_, i) => (i < 26 ? String.fromCodePoint(65 + i) : 'N' + (i + 1)))
        .join(' '),
    )
    setDraft(undefined)
  }
  async function openFile(source: File, num: number) {
    setBusy(t('Reading page…', 'Page parh rahe hain…'))
    setPages(0)
    mark([], [])
    setNotice('')
    edit('')
    try {
      const result = await readPage(source, num, canvas.current!)
      setPage(num)
      setPages(result.pages)
      setFile(source)
      edit(result.text)
      setNotice(
        result.text
          ? t(
              'PDF text extracted. Review it below.',
              'PDF ka matn neechay check karein.',
            )
          : t(
              'Choose Read text or Find circles.',
              'Read text ya Find circles chunein.',
            ),
      )
    } catch (e) {
      setError((e as Error).message || 'Could not read this page.')
    } finally {
      setBusy('')
    }
  }
  async function ocr() {
    setBusy(t('Reading English text locally…', 'Matn parh rahe hain…'))
    setError('')
    try {
      const result = await recognize(canvas.current!)
      if (result.text) edit(result.text)
      setNotice(
        result.text
          ? 'OCR confidence ' +
              result.confidence +
              '%. Check the letters and arrows.'
          : 'No readable text. Try Find circles or type the question.',
      )
    } catch {
      setError(
        'Text recognition failed. Try a clear crop or type the question.',
      )
    } finally {
      setBusy('')
    }
  }
  function circles() {
    const result = inspectDiagram(canvas.current!)
    mark(result.nodes, result.edges)
    setNotice(
      'Found ' +
        result.nodes.length +
        ' possible nodes and ' +
        result.edges.length +
        ' lines. Mark missing nodes on the page. Labels are placeholders and arrows need manual review.',
    )
  }
  function preview() {
    try {
      const result = interpret(text)
      if (
        ['frontier', 'level'].includes(result.task) &&
        result.step >
          traverse(result.graph, result.rules, [], true).visits.length
      )
        throw new Error('Step exceeds reachable node count.')
      setDraft(result)
      setError('')
    } catch (e) {
      setError((e as Error).message)
      setDraft(undefined)
    }
  }
  return (
    <section className="importer">
      <div className="row">
        <h2>{t('Import a question', 'Sawaal daalein')}</h2>
        <button type="button" onClick={close}>
          {t('Back to practice', 'Wapas')}
        </button>
      </div>
      <div className="importgrid">
        <div className="column">
          <label className="file">
            {t('Upload a page', 'Page upload karein')}
            <input
              type="file"
              disabled={!!busy}
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void openFile(f, 1)
              }}
            />
          </label>
          <small>
            {t(
              'PDF, PNG, JPG or WebP up to 16 MB. Files stay in this tab.',
              '16 MB tak. File isi browser mein rehti hai.',
            )}
          </small>
          {pages > 1 && (
            <div className="toolbar">
              <button
                type="button"
                disabled={!!busy || page === 1}
                onClick={() => file && openFile(file, page - 1)}
              >
                Previous page
              </button>
              {page} / {pages}
              <button
                type="button"
                disabled={!!busy || page === pages}
                onClick={() => file && openFile(file, page + 1)}
              >
                Next page
              </button>
            </div>
          )}
          <div hidden={!pages} className="paper">
            <canvas
              ref={canvas}
              aria-label="Worksheet preview"
              onClick={(event) => {
                if (points.length >= 60) return
                const c = event.currentTarget,
                  b = c.getBoundingClientRect()
                mark(
                  [
                    ...points,
                    {
                      x: ((event.clientX - b.left) * c.width) / b.width,
                      y: ((event.clientY - b.top) * c.height) / b.height,
                      r: 15,
                    },
                  ],
                  pairs,
                )
              }}
            />
            {points.map((p, i) => (
              <button
                type="button"
                key={p.x + ':' + p.y}
                title="Remove this marker"
                onClick={() =>
                  mark(
                    points.filter((_, j) => j !== i),
                    pairs
                      .filter(([a, b]) => a !== i && b !== i)
                      .map(([a, b]) => [a - Number(a > i), b - Number(b > i)]),
                  )
                }
                style={{
                  left: (p.x / canvas.current!.width) * 100 + '%',
                  top: (p.y / canvas.current!.height) * 100 + '%',
                }}
              >
                {labels[i] ?? '?'}
              </button>
            ))}
          </div>
          {pages > 0 && (
            <div className="toolbar">
              <button type="button" disabled={!!busy} onClick={ocr}>
                Read text
              </button>
              <button type="button" disabled={!!busy} onClick={circles}>
                Find circles
              </button>
              <button type="button" onClick={() => mark([], [])}>
                Clear marks
              </button>
            </div>
          )}
          <small>
            <output>{busy || notice}</output>
          </small>
          {points.length > 0 && (
            <>
              <label>
                <span>Labels in marker order</span>
                <input
                  value={names}
                  onChange={(e) => setNames(e.target.value)}
                />
              </label>
              <small>
                Tap a marker to remove it. Edit the pairs and direction after
                inserting.
              </small>
              <button
                type="button"
                disabled={
                  labels.length !== points.length ||
                  new Set(labels).size !== points.length
                }
                onClick={() =>
                  edit(
                    'BFS from ' +
                      labels[0] +
                      '.\nVertices: ' +
                      names +
                      '\nEdges: ' +
                      pairs
                        .map(([a, b]) => labels[a] + '-' + labels[b])
                        .join(', '),
                  )
                }
              >
                Insert diagram as text
              </button>
            </>
          )}
          {!pages && !busy && (
            <div className="guide">
              <h3>{t('What can I paste?', 'Kya paste kar sakte hain?')}</h3>
              <p>“Find the shortest path from S to T.”</p>
              <p>“DFS postorder starting at A.”</p>
              <p>“BFS queue after step 3 from 1.”</p>
              <small>
                Include an edge list, adjacency rows or binary matrix. Review
                any assumptions before starting.
              </small>
            </div>
          )}
        </div>
        <div className="column">
          <label>
            {t('Question text', 'Sawaal ka matn')}
            <textarea
              rows={6}
              placeholder={sample}
              value={text}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          <small>
            English prompts work best. Use one line for edge pairs and separate
            lines for instructions. Handwriting may need correction.
          </small>
          <div className="toolbar">
            <button
              type="button"
              disabled={!!busy}
              onClick={() => edit(sample)}
            >
              Use sample
            </button>
            <button
              type="button"
              className="primary"
              disabled={!!busy || !text.trim()}
              onClick={preview}
            >
              {t('Review question', 'Sawaal check karein')}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          {draft && (
            <div className="draft">
              <b>
                {draft.rules.algorithm} · {draft.task} ·{' '}
                {draft.graph.directed ? 'Directed' : 'Undirected'}
              </b>
              <p>
                Start {draft.rules.start} · {draft.rules.order} ·{' '}
                {draft.rules.scope}
                {(['parent', 'path', 'distance'].includes(draft.task) ||
                  draft.rules.scope === 'target') &&
                  ' · Target ' + draft.rules.target}
                {['frontier', 'level'].includes(draft.task) &&
                  ' · ' + draft.step}
              </p>
              <small>{draft.notes.join(' ')}</small>
              <Diagram
                graph={draft.graph}
                state={() => ['', 'preview']}
                pick={() => undefined}
                disabled
              />
              <p>
                {draft.graph.edges
                  .map((pair) => pair.join(draft.graph.directed ? ' → ' : '–'))
                  .join(', ')}
              </p>
              <button
                type="button"
                className="primary"
                onClick={() => apply(draft)}
              >
                {t('Confirm and practise', 'Tasdeeq aur practice')}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
