/// <reference types="vite/client" />
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
import workerPath from 'tesseract.js/dist/worker.min.js?url'
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url'
import model from '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url'
import { detect } from './engine/detect'

export async function readPage(
  file: File,
  page: number,
  canvas: HTMLCanvasElement,
) {
  if (file.size > 16 * 1024 * 1024)
    throw new Error('Choose a file under 16 MB.')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  if (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  ) {
    const pdf = await import('pdfjs-dist/legacy/build/pdf.mjs')
    pdf.GlobalWorkerOptions.workerSrc = pdfWorker
    const task = pdf.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      useSystemFonts: true,
    })
    try {
      const doc = await task.promise
      const sheet = await doc.getPage(page)
      const viewport0 = sheet.getViewport({ scale: 1 })
      const viewport = sheet.getViewport({
        scale: Math.min(3, 1650 / Math.max(viewport0.width, viewport0.height)),
      })
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      await sheet.render({ canvas, canvasContext: ctx, viewport }).promise
      const content = await sheet.getTextContent()
      const text = content.items
        .map((item) =>
          'str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '',
        )
        .join('')
      return { pages: doc.numPages, text: text.trim() }
    } finally {
      await task.destroy()
    }
  }
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw new Error('Choose PNG, JPEG, WebP or PDF.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1650 / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return { pages: 1, text: '' }
}
export async function recognize(canvas: HTMLCanvasElement) {
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng', 1, {
    // Vite fingerprints the model file. Keep Tesseract's appended filename
    // inside a URL fragment so the worker reads exactly this asset.
    langPath: model + '#local',
    workerPath,
    corePath: corePath + '#core.js',
    workerBlobURL: false,
    cacheMethod: 'none',
    errorHandler: () => undefined,
  })
  try {
    const r = await worker.recognize(canvas)
    return {
      text: r.data.text.trim(),
      confidence: Math.round(r.data.confidence),
    }
  } finally {
    await worker.terminate()
  }
}
export function inspectDiagram(canvas: HTMLCanvasElement) {
  const { width, height } = canvas
  const image = canvas.getContext('2d')!.getImageData(0, 0, width, height)
  return detect(image.data, width, height)
}
