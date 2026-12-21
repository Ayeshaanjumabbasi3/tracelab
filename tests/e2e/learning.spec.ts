import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
const click = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true }).click()
async function open(page: Page) {
  await page.goto('/')
  await page.getByText('Question generator', { exact: true }).click()
}
test('prompt, save, grade and recheck a classroom submission', async ({
  page,
}) => {
  await open(page)
  await click(page, 'My progress')
  await page.getByLabel('Student nickname').fill('Aisha')
  await click(page, 'Create or open profile')
  await click(page, 'Papers')
  await page
    .getByLabel('Describe your practice set')
    .fill('Give me 2 hard questions on Huffman and KMP')
  await click(page, 'Apply request')
  await expect(page.getByLabel('Questions per paper')).toHaveValue('2')
  await page.getByText('Generate paper', { exact: false }).click()
  const paper = await page.locator('.paper-bar code').innerText()
  await page.locator('.generated-fields input').first().fill('oops')
  await click(page, 'Save and exit')
  await click(page, 'Resume saved paper')
  await expect(page.locator('.generated-fields input').first()).toHaveValue(
    'oops',
  )
  await click(page, 'Check paper')
  await click(page, 'Confirm')
  const download = page.waitForEvent('download')
  await click(page, 'Download submission (.json)')
  const buffer = await readFile(await (await download).path())
  await click(page, 'Change topics')
  await click(page, 'Confirm')
  await click(page, 'My progress')
  await expect(page.locator('.generator progress')).toHaveCount(2)
  await click(page, 'Teacher')
  await page.getByLabel('Assignment code').fill(paper)
  await click(page, 'Prepare assignment')
  await page
    .getByLabel(/Import student submissions/)
    .setInputFiles({
      name: 'student.json',
      mimeType: 'application/json',
      buffer,
    })
  await expect(page.getByText(/1 graded/)).toBeVisible()
  const csv = page.waitForEvent('download')
  await click(page, 'Download class CSV')
  expect(await readFile(await (await csv).path(), 'utf8')).toContain(
    'Aisha,' + paper + ',0,',
  )
})
test('custom weighted graph accepts a shortest path and exposes animated steps', async ({
  page,
}) => {
  await open(page)
  await click(page, 'Custom question')
  await click(page, 'Build my question')
  await page.getByLabel('One shortest path').fill('ACBD')
  await click(page, 'Check answers')
  await expect(page.locator('.generator .right-answer')).toHaveCount(1)
  await click(page, 'Show worked solution')
  await click(page, 'Play')
  await expect(page.locator('.sort-replay')).toContainText('Step 2 of')
})
test('a mock paper expires on the original wall clock', async ({ page }) => {
  await page.clock.install()
  await open(page)
  await page.getByLabel('Questions per paper').fill('1')
  await page.getByLabel(/Mock exam minutes/).fill('1')
  await page.getByText('Generate paper', { exact: false }).click()
  await page.clock.fastForward(61000)
  await expect(page.locator('.paper-bar')).toContainText('Score 0 /')
  await expect(
    page.locator('.generated-fields input').first(),
  ).not.toBeEditable()
})
