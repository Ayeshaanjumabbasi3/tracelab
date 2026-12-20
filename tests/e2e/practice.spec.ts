import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
})

test('fix the first error by keyboard, undo and finish', async ({ page }) => {
  const status = page.getByRole('status')
  await page.getByText('Check my trace').click()
  await expect(status).toContainText('Check step 3')
  await expect(status).toContainText('after C')
  await page.getByText('Roman Urdu').click()
  await expect(status).toContainText('C ke baad')
  await page.getByText('English').click()
  await page.getByRole('button', { name: 'C · Queued' }).press('Enter')
  await page.getByText('Undo').click()
  await expect(page.locator('.queue .chips span')).toHaveText(['C', 'D', 'E'])
  for (const label of 'CDEF')
    await page.getByRole('button', { name: label + ' · Queued' }).press('Space')
  await expect(status).toContainText('Traversal complete')
  await page.getByText('Next graph').click()
  await expect(page.getByLabel('Exercise')).toHaveValue('1')
})

test('hide the queue, request a hint and stop at a disconnected component', async ({
  page,
}) => {
  await page.getByLabel('Exercise').selectOption('2')
  await page.getByLabel('Hide queue').check()
  await expect(page.locator('.queue')).toContainText('Hidden')
  await page.getByText('Hint', { exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Select A')
  await page.getByRole('textbox').fill('a,b,c,d')
  await page.getByText('Check my trace').click()
  await expect(page.getByRole('status')).toContainText('Stop at step 3')
  await page.getByText('Undo').click()
  await expect(page.getByRole('status')).toContainText('no path')
  await page.getByText('Restart').click()
  await page.getByText('Check my trace').click()
  await expect(page.getByRole('alert')).toBeVisible()
})

test('fit all six exercises at a narrow phone width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 })
  for (let i = 0; i < 6; i++) {
    await page.getByLabel('Exercise').selectOption(String(i))
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320)
  }
  await page.getByLabel('Start', { exact: true }).selectOption('A')
  await page.getByRole('button', { name: 'A · Queued' }).click()
  await expect(page.getByRole('status')).toContainText('Correct so far')
})
