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

test('grade a directed DFS question and its postorder on a custom graph', async ({
  page,
}) => {
  await page.getByText('+ My own graph').click()
  await page.getByLabel('Directed', { exact: true }).check()
  await page.getByLabel('Graph data').fill('S -> X, S -> Y, X -> Z, Y -> Z')
  await page.getByText('Use this graph').click()
  await page.getByLabel('Algorithm').selectOption('DFS')
  const answer = page.getByRole('textbox')
  const status = page.getByRole('status')
  await answer.fill('S X Y Z')
  await page.getByText('Check my trace').click()
  await expect(status).toContainText('Check step 3')
  await answer.fill('S X Z Y')
  await page.getByText('Check my trace').click()
  await expect(status).toContainText('Traversal complete')
  await page.getByLabel('Question').selectOption('finish')
  await answer.fill('Z X Y S')
  await page.getByText('Check answer').click()
  await expect(status).toContainText('Correct answer')
})

test('reject a malformed matrix then accept a different shortest path', async ({
  page,
}) => {
  await page.getByText('+ My own graph').click()
  await page.getByLabel('Input format').selectOption('matrix')
  await page.getByLabel('Graph data').fill('01;00')
  await expect(page.getByRole('alert')).toContainText('symmetric')
  await expect(page.getByText('Use this graph')).toBeDisabled()
  await page.getByLabel('Graph data').fill('0110;1001;1001;0110')
  await page.getByText('Use this graph').click()
  await page.getByLabel('Question').selectOption('path')
  await page.getByRole('textbox').fill('1 3 4')
  await page.getByText('Check answer').click()
  await expect(page.getByRole('status')).toContainText('Correct answer')
})

test('draw two edges from scratch and accept an alternative BFS traversal', async ({
  page,
}) => {
  await page.getByText('+ My own graph').click()
  await page.getByLabel('Vertices (optional)').fill('ROOT N1 N2')
  for (const label of ['ROOT', 'N1', 'ROOT', 'N2'])
    await page.getByRole('button', { name: label + ' · connect' }).click()
  await page.getByText('Use this graph').click()
  await page.getByLabel('Neighbour order').selectOption('any')
  await page.getByRole('textbox').fill('ROOT N2 N1')
  await page.getByText('Check my trace').click()
  await expect(page.getByRole('status')).toContainText('Traversal complete')
})

test('check the queue after a step and reveal the matching worked row', async ({
  page,
}) => {
  await page.getByLabel('Question').selectOption('frontier')
  await page
    .getByRole('combobox', { name: 'After step', exact: true })
    .selectOption('2')
  await page.getByRole('textbox').fill('C D E')
  await page.getByText('Check answer').click()
  await expect(page.getByRole('status')).toContainText('Correct answer')
  await page.getByText('Reveal a worked solution').click()
  await expect(page.locator('tr.focus')).toContainText('C D E')
})
