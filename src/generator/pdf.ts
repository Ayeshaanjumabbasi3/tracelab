import { PDFDocument, PDFPage, PDFFont, StandardFonts, rgb } from 'pdf-lib'
import type { Network, Problem, Worksheet } from './model'

const ink = rgb(0.06, 0.22, 0.22),
  green = rgb(0.02, 0.4, 0.31),
  muted = rgb(0.27, 0.38, 0.36),
  light = rgb(0.9, 0.95, 0.93),
  line = rgb(0.76, 0.83, 0.8)
const width = 595,
  height = 842,
  left = 42,
  right = 553
function ascii(text: string) {
  return text
    .replaceAll('→', '->')
    .replaceAll(/[–—]/g, '-')
    .replaceAll('×', 'x')
    .replaceAll('∅', 'empty')
    .replaceAll(/[^ -~]/g, ' ')
}
class Layout {
  page!: PDFPage
  y = 0
  constructor(
    readonly doc: PDFDocument,
    readonly regular: PDFFont,
    readonly bold: PDFFont,
    readonly key: boolean,
  ) {}
  text(
    value: string,
    x: number,
    y: number,
    size = 11,
    color = ink,
    font = this.regular,
  ) {
    this.page.drawText(ascii(value), { x, y: height - y, font, size, color })
  }
  rule(y: number, x = left, end = right) {
    this.page.drawLine({
      start: { x, y: height - y },
      end: { x: end, y: height - y },
      thickness: 0.7,
      color: line,
    })
  }
  workingSpace() {
    if (this.key || this.y > 680) return
    this.text('Working', left, this.y + 6, 10, muted, this.bold)
    for (let lineY = this.y + 32; lineY < 780; lineY += 24) this.rule(lineY)
  }
  next() {
    if (this.page) this.workingSpace()
    this.page = this.doc.addPage([width, height])
    this.text('TraceLab', left, 39, 16, green, this.bold)
    this.text(
      this.key ? 'WORKED SOLUTIONS' : 'PRACTICE PAPER',
      427,
      38,
      10,
      green,
      this.bold,
    )
    this.rule(53)
    this.rule(795)
    this.text(
      this.key
        ? 'Compare your method with the steps shown.'
        : 'Write one answer per line. Use spaces between labels.',
      left,
      812,
      9,
      muted,
    )
    this.y = 78
  }
  space(needed: number) {
    if (this.y + needed > 780) this.next()
  }
  lines(value: string, size: number, font: PDFFont, max = right - left) {
    const out: string[] = []
    let row = ''
    for (const word of ascii(value).split(/ +/)) {
      const next = row ? row + ' ' + word : word
      if (font.widthOfTextAtSize(next, size) <= max) {
        row = next
        continue
      }
      if (row) out.push(row)
      row = ''
      for (const c of word) {
        if (font.widthOfTextAtSize(row + c, size) > max) {
          out.push(row)
          row = ''
        }
        row += c
      }
    }
    if (row) out.push(row)
    return out
  }
  paragraph(value: string, color = ink, size = 11, font = this.regular) {
    for (const row of this.lines(value, size, font)) {
      this.space(16)
      this.text(row, left, this.y, size, color, font)
      this.y += size + 5
    }
  }
  weights(g: Network, points: Map<string, { x: number; y: number }>) {
    const reserved = [...points.values()]
    const lines = g.edges.map((e) => ({
      a: points.get(e.a)!,
      b: points.get(e.b)!,
      weight: e.weight,
    }))
    for (const edge of lines) {
      if (edge.weight === undefined) continue
      const { a, b } = edge
      const candidates = [0.5, 0.38, 0.62, 0.25, 0.75, 0.15, 0.85].map((t) => {
        const x = a.x + t * (b.x - a.x),
          y = a.y + t * (b.y - a.y)
        let clearance = Math.min(
          ...reserved.map((p) => Math.hypot(p.x - x, p.y - y) - 21),
        )
        for (const line of lines) {
          if (line === edge) continue
          const dx = line.b.x - line.a.x,
            dy = line.b.y - line.a.y
          const u = Math.max(
            0,
            Math.min(
              1,
              ((x - line.a.x) * dx + (y - line.a.y) * dy) /
                (dx * dx + dy * dy || 1),
            ),
          )
          clearance = Math.min(
            clearance,
            Math.hypot(x - line.a.x - dx * u, y - line.a.y - dy * u),
          )
        }
        return { x, y, clearance }
      })
      const best = candidates.sort((x, y) => y.clearance - x.clearance)[0]
      if (best.clearance < 0) continue
      reserved.push(best)
      const text = String(edge.weight),
        size = this.bold.widthOfTextAtSize(text, 9)
      this.page.drawRectangle({
        x: best.x - size / 2 - 1,
        y: best.y - 5,
        width: size + 2,
        height: 10,
        color: rgb(1, 1, 1),
      })
      this.text(
        text,
        best.x - size / 2,
        height - best.y + 3,
        9,
        green,
        this.bold,
      )
    }
  }
  graph(g: Network) {
    if (
      g.nodes.length > 12 ||
      g.edges.length > 25 ||
      g.nodes.some((v) => v.length > 4)
    )
      return
    this.space(188)
    const cx = width / 2,
      cy = height - this.y - 76
    const points = new Map(
      g.nodes.map((v, i) => {
        const t = (2 * Math.PI * i) / g.nodes.length
        return [v, { x: cx + 177 * Math.sin(t), y: cy + 68 * Math.cos(t) }]
      }),
    )
    for (const e of g.edges) {
      const a = points.get(e.a)!,
        b = points.get(e.b)!
      if (e.a === e.b) {
        this.page.drawCircle({
          x: a.x + 13,
          y: a.y + 8,
          size: 10,
          borderColor: green,
          borderWidth: 1,
        })
        continue
      }
      const angle = Math.atan2(b.y - a.y, b.x - a.x)
      const end = {
        x: b.x - 14 * Math.cos(angle),
        y: b.y - 14 * Math.sin(angle),
      }
      this.page.drawLine({ start: a, end, thickness: 1, color: muted })
      if (g.directed)
        for (const delta of [-0.5, 0.5])
          this.page.drawLine({
            start: end,
            end: {
              x: end.x - 7 * Math.cos(angle + delta),
              y: end.y - 7 * Math.sin(angle + delta),
            },
            thickness: 1.5,
            color: green,
          })
    }
    this.weights(g, points)
    for (const [v, p] of points) {
      this.page.drawCircle({
        ...p,
        size: 14,
        color: light,
        borderColor: green,
        borderWidth: 1,
      })
      const size = v.length > 2 ? 8 : 11
      this.text(
        v,
        p.x - this.bold.widthOfTextAtSize(v, size) / 2,
        height - p.y + 3,
        size,
        ink,
        this.bold,
      )
    }
    this.y += 178
  }
  question(q: Problem, i: number) {
    const diagram = q.graph ? 180 : 0
    const needed =
      58 +
      this.lines(q.prompt, 11, this.regular).length * 16 +
      q.data.reduce((n, s) => n + this.lines(s, 10, this.bold).length * 15, 0) +
      diagram
    const traceHeight = this.key
      ? q.steps.reduce(
          (sum, s) => sum + 15 * this.lines(s, 10, this.regular).length,
          0,
        )
      : 0
    this.space(
      Math.min(
        700,
        needed + q.fields.length * (this.key ? 44 : 34) + traceHeight,
      ),
    )
    this.page.drawRectangle({
      x: left,
      y: height - this.y - 9,
      width: right - left,
      height: 29,
      color: light,
    })
    this.text(
      'Q' + (i + 1) + '   ' + q.title,
      left + 10,
      this.y,
      13,
      ink,
      this.bold,
    )
    this.text(
      q.fields.length + ' marks',
      right - 62,
      this.y,
      10,
      green,
      this.bold,
    )
    this.y += 29
    this.paragraph(q.prompt)
    this.y += 3
    for (const data of q.data) this.paragraph(data, green, 10, this.bold)
    if (q.graph) this.graph(q.graph)
    for (const f of q.fields) {
      if (this.y + (this.key ? 48 : 36) > 780) {
        this.next()
        this.paragraph(
          'Q' + (i + 1) + '   ' + q.title + ' (continued)',
          green,
          11,
          this.bold,
        )
      }
      this.y += 4
      if (this.key) {
        this.paragraph(f.label + '   /   ' + f.example, green, 11, this.bold)
        this.paragraph(f.why, muted, 10)
      } else {
        const label =
          f.label + (f.choices ? '  (' + f.choices.join(' / ') + ')' : '')
        this.paragraph(label, ink, 10, this.bold)
        this.rule(this.y + 3)
        this.y += 15
      }
    }
    if (this.key) for (const step of q.steps) this.paragraph(step, ink, 10)
    this.y += 28
  }
}

export async function pdfBytes(sheet: Worksheet, key = false) {
  const doc = await PDFDocument.create()
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  doc.setTitle('TraceLab - ' + sheet.title + (key ? ' - Solutions' : ''))
  const layout = new Layout(doc, regular, bold, key)
  layout.next()
  layout.text(sheet.title, left, 93, 22, ink, bold)
  layout.y = 115
  layout.paragraph(sheet.subtitle, green, 10, bold)
  if (!key) {
    layout.y += 10
    layout.text('Name', left, layout.y, 10, muted)
    layout.rule(layout.y + 2, 78, 335)
    layout.text('Date', 360, layout.y, 10, muted)
    layout.rule(layout.y + 2, 390, right)
    layout.y += 25
  }
  if (sheet.graph) layout.graph(sheet.graph)
  for (const row of sheet.reference ?? []) layout.paragraph(row, ink, 10)
  layout.y += 14
  sheet.questions.forEach((q, i) => layout.question(q, i))
  layout.workingSpace()
  for (const [i, page] of doc.getPages().entries()) {
    page.drawText(i + 1 + ' / ' + doc.getPageCount(), {
      x: 510,
      y: 30,
      size: 10,
      font: bold,
      color: green,
    })
  }
  return doc.save({ useObjectStreams: false })
}
