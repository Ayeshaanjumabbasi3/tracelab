import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('review a prompt, solve it and compare without losing the answer', async ({
  page,
}) => {
  await page.getByText('Import question', { exact: true }).click()
  await page.getByText('Use sample').click()
  await page.getByText('Review question').click()
  await page.getByText('Confirm and practise').click()
  await expect(page.getByLabel('Algorithm')).toHaveValue('DFS')
  await page.getByRole('textbox').fill('A B D C E')
  await page.getByText('Check my trace').click()
  await expect(page.getByRole('status')).toContainText('Traversal complete')
  await page.getByText('Compare BFS & DFS').click()
  await page.getByText('Jump to difference').click()
  await expect(page.getByLabel('Playback step')).toHaveValue('3')
  await expect(page.locator('.current')).toHaveText(['C', 'D'])
  await page.getByText('Next step').click()
  await page.getByText('Previous').click()
  await page.getByText('Back to practice').click()
  await expect(page.getByRole('textbox')).toHaveValue('A B D C E')
})
test('recommend the right drill, resume by code and discard saved progress', async ({
  page,
}) => {
  await page.getByText('Check my trace').click()
  await page.getByText('Check my trace').click()
  await page.getByText('Practise this mistake').click()
  const code = await page.locator('code').innerText()
  expect(code).toContain('BFS-Easy-Queue_order-')
  const labels = await page.locator('.graph button').allTextContents()
  await page.getByText('Practice lab').click()
  await expect(page.locator('.scoreline strong')).toHaveText(['0', '0', '1'])
  await page.getByLabel('Remember scores').check()
  await page.reload()
  await page.getByText('Practice lab').click()
  await expect(page.locator('.scoreline strong')).toHaveText(['0', '0', '1'])
  await page.getByText('Clear history').click()
  await expect(page.locator('.scoreline strong')).toHaveText(['0', '0', '0'])
  await page.getByLabel('Practice code').fill(code)
  await page.getByText('Open code').click()
  expect(await page.locator('.graph button').allTextContents()).toEqual(labels)
})
test('recognize printed text offline and locate a simple diagram in a screenshot', async ({
  page,
  context,
}) => {
  test.setTimeout(60000)
  await page.getByText('Import question', { exact: true }).click()
  const image = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 800
    canvas.height = 400
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 800, 400)
    ctx.fillStyle = 'black'
    ctx.font = '42px sans-serif'
    ctx.fillText('BFS starting at A', 50, 70)
    ctx.fillText('Edges: A B, B C', 50, 135)
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(190, 270)
    ctx.lineTo(360, 270)
    ctx.moveTo(440, 270)
    ctx.lineTo(610, 270)
    ctx.stroke()
    for (const x of [150, 400, 650]) {
      ctx.beginPath()
      ctx.arc(x, 270, 40, 0, 2 * Math.PI)
      ctx.stroke()
    }
    return canvas.toDataURL().split(',')[1]
  })
  await context.route('**/*', (route) =>
    new URL(route.request().url()).hostname === '127.0.0.1'
      ? route.continue()
      : route.abort(),
  )
  await page.locator('input[type=file]').setInputFiles({
    name: 'graph.png',
    mimeType: 'image/png',
    buffer: Buffer.from(image, 'base64'),
  })
  await page.getByText('Find circles', { exact: true }).click()
  await expect(page.getByRole('status')).toContainText(
    '3 possible nodes and 2 lines',
  )
  await page.getByText('Read text', { exact: true }).click()
  await expect(page.getByRole('status')).toContainText('OCR confidence', {
    timeout: 35000,
  })
  await expect(page.locator('textarea')).toHaveValue(/starting/i)
  await page.getByText('Insert diagram as text').click()
  await page.getByText('Review question').click()
  await expect(page.getByText('Confirm and practise')).toBeVisible()
})

// Construct a tiny two-page document from plain text to test PDF extraction
// without keeping a binary worksheet or a student's file in the repository.
function worksheet() {
  const stream = (line: string) => {
    const data = 'BT /F1 14 Tf 20 150 Td (' + line + ') Tj ET'
    return '<< /Length ' + data.length + ' >>\nstream\n' + data + '\nendstream'
  }
  const page = (id: number) =>
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 200] /Resources << /Font << /F1 7 0 R >> >> /Contents ' +
    id +
    ' 0 R >>'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 2 /Kids [3 0 R 4 0 R] >>',
    page(5),
    page(6),
    stream('DFS from A. Edges: A B, B C'),
    stream('BFS from P. Edges: P Q, P R'),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let data = '%PDF-1.4\n'
  const offsets = objects.map((o, i) => {
    const n = data.length
    data += String(i + 1) + ' 0 obj\n' + o + '\nendobj\n'
    return String(n).padStart(10, '0') + ' 00000 n \n'
  })
  const pos = data.length
  data +=
    'xref\n0 8\n0000000000 65535 f \n' +
    offsets.join('') +
    'trailer\n<< /Size 8 /Root 1 0 R >>\nstartxref\n' +
    pos +
    '\n%%EOF\n'
  return Buffer.from(data)
}
test('switch PDF pages and confirm the second question', async ({ page }) => {
  await page.getByText('Import question', { exact: true }).click()
  await page
    .locator('input[type=file]')
    .setInputFiles({
      name: 'exam.pdf',
      mimeType: 'application/pdf',
      buffer: worksheet(),
    })
  await expect(page.locator('textarea')).toHaveValue(/DFS from A/, {
    timeout: 12000,
  })
  await page.getByText('Next page').click()
  await expect(page.locator('textarea')).toHaveValue(/BFS from P/)
  await page.getByText('Review question').click()
  await page.getByText('Confirm and practise').click()
  await expect(page.getByLabel('Start', { exact: true })).toHaveValue('P')
})
