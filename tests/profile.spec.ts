import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import pdfCards from '../src/data/cards.json' with { type: 'json' }
import aiscCards from '../src/data/aisc_cards.json' with { type: 'json' }
import topics from '../src/data/d1.json' with { type: 'json' }
import checks from '../src/data/checks.json' with { type: 'json' }

const deck = [...pdfCards, ...aiscCards]

test('personal rewards spend points without changing lifetime XP, restore recovers awards and redemptions', async ({
  page,
}) => {
  await page.goto('./#quest/1.1')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Make a decision')
  for (const q of [topics[0].decision, checks[0]]) {
    await page.locator('.option').nth(q.answer).click()
    await click('Check answer')
    if (q === topics[0].decision) await click('Quick check')
  }
  await page.getByRole('navigation').getByText('Rewards').click()
  await page.getByPlaceholder('A walk in the park').fill('Walk')
  await page.getByRole('spinbutton').fill('40')
  await click('Add')
  page.on('dialog', (d) => d.accept())
  const walk = page.locator('.reward').filter({ hasText: 'Walk' })
  await walk.getByRole('button', { name: 'Redeem' }).click()
  await expect(page.getByText('5 points available', { exact: true })).toBeVisible()
  await expect(page.getByText(/45 lifetime XP/)).toBeVisible()
  await expect(walk.getByRole('button', { name: 'Redeem' })).toBeDisabled()
  await page.getByLabel('Settings and backups').click()
  const exporting = page.waitForEvent('download')
  await click('Export backup')
  const buffer = await readFile(await (await exporting).path())
  await click('Reset progress')
  await expect(page.getByLabel('0 reward points', { exact: true })).toBeVisible()
  await page.getByLabel('Settings and backups').click()
  const upload = page.locator('input[type=file]')
  await upload.setInputFiles({
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  })
  await expect(page.getByRole('alert')).toContainText('invalid')
  await upload.setInputFiles({ name: 'ok.json', mimeType: 'application/json', buffer })
  await expect(page.getByLabel('5 reward points', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('5 reward points', { exact: true })).toBeVisible()
  await expect(page.locator('.summary')).toContainText('45 / 500 XP')
})
test('flashcards remember a revealed card after a reload, then schedule a miss for tomorrow', async ({
  page,
}) => {
  const now = Date.now()
  await page.clock.setFixedTime(now)
  await page.goto('./#flash/1.7')
  await page.getByRole('button', { name: /Study 1 card/ }).click()
  await page.getByText('Reveal definition').click()
  const card = deck.find((c) => c.refs.includes('1.7'))!
  await expect(page.getByText(card.definition)).toBeVisible()
  await page.reload()
  await expect(page.getByText(card.definition)).toBeVisible()
  await page.getByText('Review again').click()
  await expect(page.getByText(/1 reviewed · 0 due/)).toBeVisible()
  await page.clock.setFixedTime(now + 86400000)
  await page.reload()
  await expect(page.getByText(/1 reviewed · 1 due/)).toBeVisible()
})
test('matching round persists and can be completed with a keyboard', async ({ page }) => {
  await page.goto('./#match')
  await page.getByText('Start round').click()
  const terms = page.locator('.pair:nth-child(1)')
  for (let i = 0; i < 4; i++) {
    const name = await terms.nth(i).textContent()
    const card = deck.find((c) => c.term === name)!
    await terms.nth(i).press('Enter')
    await page.getByText(card.definition, { exact: true }).press('Enter')
    if (i === 1) {
      await expect(page.getByText('2 / 4 pairs')).toBeVisible()
      await page.reload()
      await expect(page.getByText('2 / 4 pairs')).toBeVisible()
    }
  }
  await expect(page.getByText('All four matched')).toBeVisible()
})
test('the library filters missions and both originals open under the project path', async ({
  page,
  request,
}) => {
  await page.goto('./#library')
  await page.getByRole('searchbox').fill('1.1')
  await expect(page.locator('a[href="#quest/1.1"]')).toBeVisible()
  for (const link of await page.locator('.game').all()) {
    const response = await request.get((await link.getAttribute('href'))!)
    expect(response.status()).toBe(200)
    expect((await response.body()).subarray(0, 4).toString()).toBe('%PDF')
  }
})
test('navigation and course pages fit narrow mobile screens', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('./')
  for (const route of [
    '',
    'domain/1',
    'domain/3',
    'quest/6.2',
    'practice',
    'progress',
    'rewards',
    'library',
    'settings',
    'flash',
    'run/final',
    'run/exam2',
  ]) {
    await page.goto('./#' + route)
    await page.waitForTimeout(120)
    await expect(page.locator('main')).toBeVisible()
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      route,
    ).toBeLessThanOrEqual(360)
  }
})
