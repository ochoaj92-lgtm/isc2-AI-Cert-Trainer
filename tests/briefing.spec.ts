import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Section } from '../src/catalog'

const d1: Section[] = JSON.parse(
  readFileSync(new URL('../src/data/d1.json', import.meta.url), 'utf8'),
)

test('briefing plays concrete slide visuals, diagram interactions, checkpoint, and deep dive tabs', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await page.goto('./#quest/1.1')
  const player = page.getByRole('region', { name: 'Animated lesson player' })
  await expect(player).toBeVisible()
  await expect(page.getByText(d1[0].brief)).toBeVisible()
  await expect(player.locator('.film-art')).toBeVisible()

  // Jump to Scene 3 and confirm concrete slide content renders on the animated stage
  await page.getByRole('button', { name: /Where does the lesson come from\?/ }).click()
  await expect(player.getByRole('heading', { name: 'Five ways machines learn' })).toBeVisible()
  await expect(player.getByRole('cell', { name: 'Supervised', exact: true })).toBeVisible()
  await expect(player.getByRole('cell', { name: 'Unsupervised', exact: true })).toBeVisible()
  await expect(player.getByRole('cell', { name: 'Reinforcement', exact: true })).toBeVisible()

  // Toggle stage mode to Diagram and click a labeled node to advance beat
  await player.getByRole('button', { name: 'Diagram' }).click()
  await expect(player.locator('.film-art')).toBeVisible()
  await player.locator('.film-art [role="button"]').nth(1).click()
  await expect(player.locator('.film-steps button').nth(1)).toHaveAttribute('aria-current', 'step')

  // Open Pause & predict checkpoint, answer it, and continue
  await page.getByRole('button', { name: /Pause & predict/ }).click()
  await expect(player.getByText('Pause & predict · Ungraded')).toBeVisible()
  await player.locator('.option').first().click()
  await expect(player.getByRole('status')).toContainText('Correct.')
  await player.getByRole('button', { name: 'Continue briefing' }).click()
  await expect(player.locator('.film-steps')).toBeVisible()

  // Exercise all 5 MaterialDeck tabs including the merged AISC Topic guide
  const deck = page.getByRole('region', { name: 'In-depth lesson material' })
  await expect(deck.getByRole('tab', { name: /Slides/ })).toHaveAttribute('aria-selected', 'true')
  await expect(deck.getByRole('heading', { name: 'Three levels of AI' })).toBeVisible()

  await deck.getByRole('tab', { name: /Topic guide/ }).click()
  await expect(deck.getByRole('heading', { name: /AI types, evolution/ })).toBeVisible()
  await expect(deck.locator('.aisc-tip')).toBeVisible()
  await expect(deck.locator('.aisc-role')).toBeVisible()
  await expect(deck.locator('.aisc-svg svg')).toBeVisible()
  await deck.locator('.aisc-practice .option').first().click()
  await expect(deck.locator('.aisc-practice [role="status"]')).toBeVisible()
  await expect(deck.locator('.aisc-practice .wrong-reasons')).toBeVisible()

  await deck.getByRole('tab', { name: /Book deep dive/ }).click()
  await expect(deck.getByRole('heading', { name: 'From rules to learning' })).toBeVisible()
  await expect(deck.getByText(/Table 1\.2: Machine learning paradigms/)).toBeVisible()

  await deck.getByRole('tab', { name: /Exam points & terms/ }).click()
  const firstPoint = deck.locator('.exam-check-item').first()
  await firstPoint.click()
  await expect(firstPoint).toHaveAttribute('aria-pressed', 'true')
  const firstTerm = deck.locator('.term-card').first()
  await firstTerm.click()
  await expect(firstTerm).toHaveAttribute('aria-expanded', 'true')

  await deck.getByRole('tab', { name: 'Transcript' }).click()
  await deck.locator('.transcript-cue').nth(4).click()
  await expect(player.getByRole('heading', { name: 'Follow one temperature reading' })).toBeVisible()

  // Mobile viewport overflow check
  await page.setViewportSize({ width: 390, height: 844 })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflow).toBe(false)
  expect(errors).toEqual([])
})
