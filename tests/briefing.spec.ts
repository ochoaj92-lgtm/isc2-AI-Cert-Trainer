import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Section } from '../src/catalog'

const d1: Section[] = JSON.parse(
  readFileSync(new URL('../src/data/d1.json', import.meta.url), 'utf8'),
)
const d2: Section[] = JSON.parse(
  readFileSync(new URL('../src/data/d2.json', import.meta.url), 'utf8'),
)

test('briefing plays aligned Domain 1 slide visuals, drag-and-drop labs, checkpoint, and deep dive tabs', async ({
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
  // Scene 1 immediately shows the aligned course slide instead of legacy cartoon story art
  await expect(player.getByRole('heading', { name: 'Three levels of AI' })).toBeVisible()
  await expect(player.locator('.film-art')).toHaveCount(0)

  // Toggle stage mode to Diagram on Scene 1 and click a labeled node to advance beat
  await player.getByRole('button', { name: 'Diagram' }).click()
  await expect(player.locator('.film-art')).toBeVisible()
  await player.locator('.film-art [role="button"]').nth(1).click()
  await expect(player.locator('.film-steps button').nth(1)).toHaveAttribute('aria-current', 'step')

  // Jump to Scene 2 and confirm Five ways machines learn table renders on the stage
  await page.getByRole('button', { name: /Five Machine Learning Paradigms/ }).click()
  await expect(player.getByRole('heading', { name: 'Five ways machines learn' })).toBeVisible()
  await expect(player.getByRole('cell', { name: 'Supervised', exact: true })).toBeVisible()
  await expect(player.getByRole('cell', { name: 'Unsupervised', exact: true })).toBeVisible()
  await expect(player.getByRole('cell', { name: 'Reinforcement', exact: true })).toBeVisible()

  // Open Drag-and-Drop Lab 1 from sidebar, exercise dragTo + click placement, mobile check, and verification
  const labBtn = page.getByRole('button', { name: /Match the ML Paradigm to Its Training Signal/ })
  await labBtn.click()
  await expect(player.getByRole('heading', { name: 'Match the ML Paradigm to Its Training Signal' })).toBeVisible()
  const checkBtn = player.getByRole('button', { name: 'Check answers' })
  await expect(checkBtn).toBeDisabled()

  await player
    .getByRole('button', { name: 'Supervised learning', exact: true })
    .dragTo(player.locator('.lab-slot', { hasText: 'Human-labeled input and output examples' }))

  for (const [item, target] of [
    ['Unsupervised learning', 'Unlabeled data grouped into clusters or anomalies'],
    ['Self-supervised learning', 'Next-token or masked-word prediction on raw text'],
    ['Reinforcement learning', 'Trial-and-error actions tuned by reward scores'],
  ]) {
    await player.getByRole('button', { name: item, exact: true }).click()
    await player.locator('.lab-slot', { hasText: target }).click()
  }

  await page.setViewportSize({ width: 390, height: 844 })
  const labOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(labOverflow).toBe(false)
  await page.setViewportSize({ width: 1280, height: 800 })

  await expect(checkBtn).toBeEnabled()
  await checkBtn.click()
  await expect(player.getByRole('status')).toContainText('Verified.')
  await expect(labBtn.locator('svg')).toHaveCount(2)
  await player.getByRole('button', { name: 'Continue briefing' }).click()
  await expect(player.locator('.film-steps')).toBeVisible()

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
  await expect(player.getByRole('heading', { name: 'Five Machine Learning Paradigms' })).toBeVisible()

  // Mobile viewport overflow check
  await page.setViewportSize({ width: 390, height: 844 })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(overflow).toBe(false)
  expect(errors).toEqual([])
})

test('Domain 2 briefing renders aligned governance slides and orderable drag-and-drop labs', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await page.goto('./#quest/2.1')
  const player = page.getByRole('region', { name: 'Animated lesson player' })
  await expect(player).toBeVisible()
  await expect(page.getByText(d2[0].brief)).toBeVisible()
  await expect(player.getByRole('heading', { name: 'The main rules at a glance' })).toBeVisible()
  await expect(player.locator('.film-art')).toHaveCount(0)
  await expect(player.getByRole('cell', { name: 'EU AI Act', exact: true })).toBeVisible()
  await expect(player.getByRole('cell', { name: 'NIST AI RMF', exact: true })).toBeVisible()

  const orderBtn = page.getByRole('button', { name: /Order the AI Governance Document Hierarchy/ })
  await orderBtn.click()
  await expect(player.getByRole('heading', { name: 'Order the AI Governance Document Hierarchy' })).toBeVisible()
  const checkBtn = player.getByRole('button', { name: 'Check answers' })
  await expect(checkBtn).toBeDisabled()

  await player
    .getByRole('button', { name: '1. Policy: high-level leadership mandate and acceptable use rules', exact: true })
    .dragTo(player.locator('.lab-slot', { hasText: 'Step 1' }))

  for (const [step, target] of [
    ['2. Standard: specific measurable controls for high-risk systems', 'Step 2'],
    ['3. Procedure: mandatory step-by-step instructions for teams', 'Step 3'],
    ['4. Guideline: recommended best practices allowing flexibility', 'Step 4'],
  ]) {
    await player.getByRole('button', { name: step, exact: true }).click()
    await player.locator('.lab-slot', { hasText: target }).click()
  }

  await page.setViewportSize({ width: 390, height: 844 })
  const labOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  )
  expect(labOverflow).toBe(false)
  await page.setViewportSize({ width: 1280, height: 800 })

  await expect(checkBtn).toBeEnabled()
  await checkBtn.click()
  await expect(player.getByRole('status')).toContainText('Verified.')
  await expect(orderBtn.locator('svg')).toHaveCount(2)
  expect(errors).toEqual([])
})

test('Domains 3 through 6 align multi-scene slides and interactive drag-and-drop labs', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  // Quest 3.7 shares p.190 across Scenes 3 and 4 cleanly
  await page.goto('./#quest/3.7')
  const player = page.getByRole('region', { name: 'Animated lesson player' })
  await expect(player.getByRole('heading', { name: 'Outside datasets can be risky' })).toBeVisible()
  await expect(player.locator('.film-art')).toHaveCount(0)
  await page.getByRole('button', { name: /Inherited Data and IP Risks in Base Models/ }).click()
  await expect(player.getByRole('heading', { name: 'What you inherit from a foundation model' })).toBeVisible()
  await page.getByRole('button', { name: /Inherited Backdoors, Safety Gaps, and Pinning/ }).click()
  await expect(player.getByRole('heading', { name: 'What you inherit from a foundation model' })).toBeVisible()

  // Quest 4.2 orderable GPU isolation lab
  await page.goto('./#quest/4.2')
  const gpuBtn = page.getByRole('button', { name: /Order Accelerator Isolation From Strongest to Weakest/ })
  await gpuBtn.click()
  await player
    .getByRole('button', { name: '1. Dedicated single-tenant physical host (strongest isolation)', exact: true })
    .dragTo(player.locator('.lab-slot', { hasText: 'Step 1' }))
  for (const [step, target] of [
    ['2. Dedicated whole GPU assigned to one tenant at a time', 'Step 2'],
    ['3. Hardware Multi-Instance GPU (MIG) isolated memory and compute slices', 'Step 3'],
    ['4. Software time-slicing sharing turns on the same GPU (weakest)', 'Step 4'],
  ]) {
    await player.getByRole('button', { name: step, exact: true }).click()
    await player.locator('.lab-slot', { hasText: target }).click()
  }
  await player.getByRole('button', { name: 'Check answers' }).click()
  await expect(player.getByRole('status')).toContainText('Verified.')
  await expect(gpuBtn.locator('svg')).toHaveCount(2)

  // Quest 5.3 multi-scene slide check and Quest 6.6 final section check + match lab
  await page.goto('./#quest/5.3')
  await page.getByRole('button', { name: /Detecting Confused Deputies and Tool Abuse/ }).click()
  await expect(player.getByRole('heading', { name: 'Agents, secrets and tools' })).toBeVisible()
  await page.getByRole('button', { name: /Exposed Secrets, Honeytokens, and MCP Changes/ }).click()
  await expect(player.getByRole('heading', { name: 'Agents, secrets and tools' })).toBeVisible()

  await page.goto('./#quest/6.6')
  await expect(player.getByRole('heading', { name: 'Targeted fixes' })).toBeVisible()
  await page.getByRole('button', { name: /Order the AI Vulnerability Mitigation Sequence/ }).click()
  await expect(player.getByRole('heading', { name: 'Order the AI Vulnerability Mitigation Sequence' })).toBeVisible()
  expect(errors).toEqual([])
})
