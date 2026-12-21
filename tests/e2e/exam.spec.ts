import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.getByText('Exam studio', { exact: true }).click()
})
test('mark partial work, print safely, return to a flagged section and retry missed questions', async ({
  page,
}) => {
  await page.getByText('Start exam', { exact: false }).click()
  await page.getByLabel('BFS', { exact: true }).fill('ABCDEF')
  await page.getByLabel('DFS', { exact: true }).fill('ABDECF')
  await page.getByText('Next question', { exact: false }).click()
  await page.getByLabel('Queue after 1', { exact: true }).fill('B C')
  await page.getByText('Flag for review').click()
  await page.getByText('Solve', { exact: true }).click()
  await page.getByText('Exam studio', { exact: true }).click()
  await expect(page.getByLabel('Queue after 1', { exact: true })).toHaveValue(
    'B C',
  )
  await expect(page.getByLabel('Section 2 Queue & stack flagged')).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  const paper = page.locator('.paper-copy')
  await expect(paper).toBeVisible()
  await expect(paper).not.toContainText('ABCDEF')
  await expect(paper).not.toContainText('Example')
  await page.emulateMedia({ media: 'screen' })
  await page.getByText('Submit exam').click()
  await expect(page.locator('.exam-note')).toContainText('1 flagged')
  await page.getByText('Confirm submission').click()
  await expect(page.locator('.timer strong')).toHaveText('3 / 28')
  await expect(page.getByText('1. Visit orders · 2/2')).toBeVisible()
  await expect(paper).toContainText('ABCDEF')
  await page.getByText('Retry missed sections (5)').click()
  await expect(page.getByLabel('Queue after 1', { exact: true })).toHaveValue(
    '',
  )
  await expect(page.getByLabel('Section 1 Queue & stack')).toBeVisible()
})
test('validate codes and expire an exam while another tab is open', async ({
  page,
}) => {
  await page.clock.install()
  await page.getByRole('button', { name: 'Exam code' }).click()
  await page.getByLabel('Exam code', { exact: true }).fill('EX-Q-0')
  await page.getByText('Start exam', { exact: false }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByLabel('Exam code', { exact: true }).fill('EX-M-42')
  await page.getByLabel('Time limit').selectOption('5')
  await page.getByText('Start exam', { exact: false }).click()
  await page.getByText('Solve', { exact: true }).click()
  await page.clock.fastForward(301000)
  await page.getByText('Exam studio', { exact: true }).click()
  await expect(page.locator('.exam-head')).toContainText('Time expired')
  await expect(page.locator('.exam-head')).toContainText('EX-M-42')
  await expect(page.getByRole('textbox')).toHaveCount(0)
})
test('work through all six sections on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.getByText('Generate', { exact: true }).click()
  await page.getByLabel('Difficulty').selectOption('Hard')
  await page.getByText('Start exam', { exact: false }).click()
  for (let i = 1; i <= 6; i++) {
    await page
      .getByRole('button', { name: new RegExp('^Section ' + i) })
      .click()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320)
  }
})
