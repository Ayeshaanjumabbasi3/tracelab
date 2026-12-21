import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { buildPaper, code, allMask } from '../../src/generator/build'
async function pdf(page: Page, answers = false) {
  const pending = page.waitForEvent('download')
  await page
    .getByRole('button', {
      name: answers ? 'Download solutions PDF' : 'Download PDF',
      exact: true,
    })
    .click()
  const download = await pending
  expect(download.suggestedFilename()).toMatch(/\.pdf$/)
  const buffer = await readFile(await download.path())
  expect(buffer.toString('ascii', 0, 5)).toBe('%PDF-')
  return buffer
}
test('open a PDF from a partially completed exam without answer content', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByText('Exam studio', { exact: true }).click()
  await page.getByRole('button', { name: /Start exam/ }).click()
  await page.getByLabel('BFS', { exact: true }).fill('PRIVATEANSWER')
  const buffer = await pdf(page)
  await expect(page.getByText('Download solutions PDF')).toHaveCount(0)
  await page.getByText('Import question', { exact: true }).click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'paper.pdf', mimeType: 'application/pdf', buffer })
  const text = page.locator('textarea')
  await expect(text).toHaveValue(/Graph traversal exam/, { timeout: 15000 })
  expect(await text.inputValue()).not.toMatch(/PRIVATEANSWER|WORKED SOLUTIONS/)
})
test('reproduce a printable mixed set, mark a response and show work', async ({
  page,
}) => {
  await page.goto('/')
  await page.getByText('Question generator', { exact: true }).click()
  const spec = { mask: allMask, count: 18, level: 3, seed: 42 }
  const paper = buildPaper(spec)
  await page.getByLabel('Paper code', { exact: true }).fill(code(spec))
  await page.getByRole('button', { name: 'Load paper' }).click()
  const cards = page.locator('.generated-question')
  await expect(cards).toHaveCount(18)
  await expect(cards.first()).toContainText(paper.questions[0].title)
  await cards
    .first()
    .locator('input')
    .first()
    .fill(paper.questions[0].fields[0].example)
  await page.getByRole('button', { name: 'Check paper' }).click()
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(page.locator('.paper-bar')).toContainText('Score 1 /')
  await cards.first().getByText('Show worked solution').click()
  await expect(cards.first().locator('.solution-trace')).toContainText(
    paper.questions[0].steps[0],
  )
  await pdf(page, true)
  await page.getByText('Retry missed questions').click()
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  await expect(cards.first().locator('input').first()).toHaveValue('')
})
test('select a single topic and generate new inputs at phone width', async ({
  page,
}) => {
  await page.setViewportSize({ width: 350, height: 740 })
  await page.goto('/')
  await page.getByText('Question generator', { exact: true }).click()
  await page.getByText('Clear topics').click()
  await page.getByRole('button', { name: 'Dijkstra' }).click()
  await page.getByLabel('Questions per paper').fill('3')
  await page.getByText('Generate paper', { exact: false }).click()
  await expect(page.locator('.generated-question h2')).toHaveCount(3)
  const old = await page.locator('.paper-bar code').innerText()
  await page.getByText('New inputs', { exact: true }).click()
  await expect(page.locator('.paper-bar code')).not.toHaveText(old)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(350)
})

test('focus on the five new topics and step through a heap on a phone', async ({
  page,
}) => {
  await page.setViewportSize({ width: 350, height: 760 })
  await page.goto('/')
  await page.getByText('Question generator', { exact: true }).click()
  await page
    .getByRole('button', { name: 'Practise the five new topics' })
    .click()
  await expect(page.getByLabel('Questions per paper')).toHaveValue('5')
  await expect(page.locator('.topic-pills [aria-pressed=true]')).toHaveCount(5)
  await page.getByText('Generate paper', { exact: false }).click()
  const cards = page.locator('.generated-question')
  await expect(cards).toHaveCount(5)
  await expect(page.getByText('Show worked solution')).toHaveCount(0)
  await pdf(page)
  await page.getByRole('button', { name: 'Check paper' }).click()
  await page.getByRole('button', { name: 'Confirm', exact: true }).click()
  const heap = cards.filter({ hasText: 'Heap sort' })
  await heap.getByText('Show worked solution').click()
  const tree = heap.locator('.heap-tree')
  await expect(tree).toBeVisible()
  await expect(tree).toHaveCSS('position', 'static')
  const next = heap.getByText('Next step')
  await next.click()
  await expect(heap.locator('.sort-replay')).toContainText('Step 2 of')
  await heap.getByText('Previous step').click()
  await expect(heap.getByText('Previous step')).toBeDisabled()
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(350)
})
