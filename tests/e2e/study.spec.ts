import { test, expect, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function openExam(page: Page) {
  await page.getByText('Exam studio', { exact: true }).click()
}
async function start(page: Page) {
  await page.getByRole('button', { name: /Start exam/ }).click()
}
async function submit(page: Page) {
  await page.getByText('Submit exam', { exact: true }).click()
  await page.getByText('Confirm submission').click()
}
test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await openExam(page)
})
test('restore flags and answers, apply the original deadline and clear the device', async ({
  page,
}) => {
  await page.clock.install()
  await page.getByLabel('Remember exam and scores').check()
  await page.getByLabel('Time limit').selectOption('5')
  await start(page)
  await page.getByText('Next question', { exact: false }).click()
  await page.getByText('Flag for review').click()
  await page.getByLabel('Queue after 1', { exact: true }).fill('B C')
  await page.clock.fastForward(120000)
  await page.reload()
  await openExam(page)
  await expect(page.getByLabel('Queue after 1', { exact: true })).toHaveValue(
    'B C',
  )
  await expect(page.getByText('Unflag')).toBeVisible()
  await page.clock.fastForward(181000)
  await expect(page.locator('.exam-head')).toContainText('Time expired')
  await page.reload()
  await page.getByText('Study plan', { exact: true }).click()
  await expect(page.locator('.rounds li')).toHaveCount(1)
  await page.getByText('Clear study data').click()
  await page.getByText('Delete exam and scores').click()
  await page.reload()
  await openExam(page)
  await expect(page.getByLabel('Remember exam and scores')).not.toBeChecked()
  await expect(page.getByText('Start exam', { exact: false })).toBeVisible()
})
test('recommend the attempted mistake over blanks and start a single fresh topic', async ({
  page,
}) => {
  await start(page)
  await page.getByLabel('BFS', { exact: true }).fill('ABCDEF')
  await page.getByText('Next question', { exact: false }).click()
  await page.getByLabel('Queue after 1', { exact: true }).fill('X')
  await submit(page)
  await page.getByText('View study plan', { exact: false }).click()
  await expect(page.locator('.focus-card h2')).toHaveText('Queue & stack')
  await expect(page.locator('.focus-card')).toContainText(
    '1 incorrect out of 1 attempted',
  )
  await page.setViewportSize({ width: 320, height: 740 })
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320)
  await page.getByLabel('Graph difficulty').selectOption('Hard')
  await page.getByText('Start focused drill', { exact: false }).click()
  await expect(page.locator('.exam-head')).toContainText('EX-H-')
  await expect(
    page.getByLabel('Exam sections').getByRole('button'),
  ).toHaveCount(1)
  await expect(page.getByLabel('Queue after 1', { exact: true })).toHaveValue(
    '',
  )
  await page.reload()
  await page.getByText('Study plan', { exact: true }).click()
  await expect(page.locator('.rounds li')).toHaveCount(0)
})
test('download and preview a paper without responses and reject a damaged file', async ({
  page,
}) => {
  await page.getByLabel('Neighbour order').selectOption('desc')
  await page.getByLabel('Time limit').selectOption('10')
  await start(page)
  await page.getByLabel('BFS', { exact: true }).fill('PRIVATEANSWER')
  const download = page.waitForEvent('download')
  await page.getByText('Share editable paper (.json)', { exact: true }).click()
  const bytes = await readFile(await (await download).path())
  expect(bytes.toString()).not.toMatch(
    /PRIVATEANSWER|"answers"|"flags"|"example"/,
  )
  await page.reload()
  await openExam(page)
  await page.getByText('Open paper', { exact: true }).click()
  const input = page.getByLabel('Question file')
  await input.setInputFiles({
    name: 'wrong.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByRole('alert')).toContainText('Cannot read')
  await expect(page.getByRole('button', { name: /Start exam/ })).toBeDisabled()
  await input.setInputFiles({
    name: 'paper.json',
    mimeType: 'application/json',
    buffer: bytes,
  })
  await expect(page.locator('.reference')).toContainText('Descending')
  await expect(page.getByLabel('Time limit')).toHaveValue('10')
  await start(page)
  await expect(page.getByLabel('BFS', { exact: true })).toHaveValue('')
  await expect(page.locator('.exam-head')).toContainText('Shared paper')
})
