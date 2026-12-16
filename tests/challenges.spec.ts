import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Item, Question, Section } from '../src/catalog'
import type { State } from '../src/engine'

// Use the same local content in the test runner, independent of the browser bundle.
function bank<T>(name: string): T[] {
  return JSON.parse(readFileSync(new URL('../src/data/' + name + '.json', import.meta.url), 'utf8'))
}
const topics = [1, 2, 3, 4, 5, 6].flatMap((n) => bank<Section>('d' + n))
const checks = bank<Question>('checks')
const exam = bank<Question>('exams').slice(0, 160)
const aiscBoss = bank<Question>('aisc_boss')
const prompts = new Map([
  ...topics.flatMap((t) =>
    t.boss.map((q, i) => [q.prompt, { ...q, ref: t.ref, core: i === 0 }] as const),
  ),
  ...aiscBoss.map((q) => [q.prompt, { ...q, core: false }] as const),
])

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const options = (page: Page) => page.locator('main .option')
const wrong = (q: Item) => (q.answer + 1) % q.options.length

async function answerBossQuestion(page: Page, correct = true) {
  const text = await page.locator('h2.question').innerText()
  const q = prompts.get(text)
  if (!q) throw Error('Unexpected challenge prompt: ' + text)
  await options(page)
    .nth(correct ? q.answer : wrong(q))
    .click()
  return q
}

test('correcting a decision completes the quest and preserves the first miss', async ({ page }) => {
  const decision = topics[0].decision
  const check = checks[0]
  await page.goto('./')
  await page.getByRole('link', { name: 'Start quest' }).click()
  await expect(page.getByText(topics[0].brief)).toBeVisible()
  await button(page, 'Make a decision').click()
  await expect(button(page, 'Check answer')).toBeDisabled()
  await options(page).nth(wrong(decision)).click()
  await button(page, 'Check answer').click()
  await expect(page.getByText('Take another look')).toBeVisible()
  await expect(page.getByText(decision.reason)).toBeVisible()
  await expect(page.getByRole('link', { name: '0 reward points', exact: true })).toBeVisible()
  await button(page, 'Try again').click()
  await options(page).nth(decision.answer).click()
  await button(page, 'Check answer').click()
  await expect(page.getByRole('link', { name: '10 reward points' })).toBeVisible()
  await button(page, 'Quick check').click()
  await page.getByRole('checkbox').check()
  await options(page).nth(check.answer).click()
  await button(page, 'Check answer').click()
  await expect(page.getByText(check.reason)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Slides p. ' + check.page })).toHaveAttribute(
    'href',
    /Slides\.pdf#page=12$/,
  )
  await button(page, 'View debrief').click()
  await expect(page.getByText(topics[0].trap)).toBeVisible()
  await expect(page.getByRole('link', { name: '45 reward points' })).toBeVisible()
  await page.getByRole('link', { name: 'Domain 1', exact: true }).click()
  await expect(page.getByText(/1 of 7 quests complete.*50% first-try accuracy/)).toBeVisible()
  await page.reload()
  await expect(page.locator('a[href="#quest/1.1"]')).toContainText('Review')
  await page.getByRole('navigation').getByText('Progress').click()
  await expect(page.getByText('1 of 41 quests complete')).toBeVisible()
  await expect(page.locator('a[href="#flash/1.1"]')).toBeVisible()
})

test('an optional boss covers its domain and leaves a reviewable report', async ({ page }) => {
  await page.goto('./#domain/2')
  await page.getByRole('link', { name: 'Optional domain boss' }).click()
  await button(page, 'Start domain 2 boss').click()
  const seen = new Set<string>()
  for (let i = 0; i < 10; i++) {
    const q = await answerBossQuestion(page, i > 0)
    seen.add(q.ref)
    await button(page, i === 9 ? 'Finish' : 'Next').click()
  }
  expect(seen).toEqual(new Set(topics.filter((t) => t.ref.startsWith('2.')).map((t) => t.ref)))
  await button(page, 'Submit answers').click()
  await expect(page.getByText('9 / 10 correct')).toBeVisible()
  await expect(page.getByText(/Boss defeated!/)).toBeVisible()
  await expect(page.getByRole('link', { name: '150 reward points' })).toBeVisible()
  await expect(page.locator('main details')).toHaveCount(1)
  await button(page, 'All questions').click()
  await expect(page.locator('main details')).toHaveCount(10)
  await page.getByRole('navigation').getByText('Progress').click()
  await page.reload()
  await page.getByRole('link', { name: /Domain 2 boss.*9 \/ 10/ }).click()
  await expect(page.getByRole('heading', { name: 'Domain 2 boss results' })).toBeVisible()
})

test('the sprint deadline continues while away and submits once on expiry', async ({ page }) => {
  const start = Date.now()
  await page.clock.setFixedTime(new Date(start))
  await page.goto('./#practice')
  const sprint = page.getByRole('link', { name: /Timed sprint/ })
  await sprint.click()
  await button(page, 'Start timed sprint').click()
  await expect(page.getByText('05:00')).toBeVisible()
  const q = await answerBossQuestion(page)
  await page.getByRole('navigation').getByText('Practice').click()
  await expect(sprint).toContainText('Resume · 1 answered')
  await page.clock.setFixedTime(new Date(start + 298_000))
  await sprint.click()
  await expect(page.getByText('00:02')).toBeVisible()
  await expect(options(page).nth(q.answer)).toHaveAttribute('aria-pressed', 'true')
  await page.clock.setFixedTime(new Date(start + 300_000))
  await expect(page.getByRole('heading', { name: 'Timed sprint results' })).toBeVisible()
  await expect(page.getByText('1 / 10 correct')).toBeVisible()
  await expect(page.locator('details summary').filter({ hasText: 'Skipped' })).toHaveCount(9)
  await page.getByRole('navigation').getByText('Practice').click()
  await expect(sprint).toContainText('Best · 1 / 10 in 05:00')
  await page.getByRole('navigation').getByText('Progress').click()
  await expect(page.locator('a[href^="#report/"]')).toHaveCount(1)
})

test('exam review preserves guesses, scores skips, and reveals reasons only after submission', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date())
  await page.goto('./#practice')
  await page.getByRole('link', { name: /Practice exam 1/ }).click()
  await button(page, 'Start practice exam 1').click()
  await expect(page.getByText('3:00:00')).toBeVisible()
  await expect(page.getByText(exam[0].prompt)).toBeVisible()
  await page.getByRole('checkbox').check()
  await options(page).nth(exam[0].answer).click()
  await expect(page.getByText(exam[0].reason)).toHaveCount(0)
  await button(page, 'Next').click()
  await options(page).nth(wrong(exam[1])).click()
  await button(page, 'Next').click()
  await button(page, 'Skip').click()
  await page.getByText('Review answers · 158 remaining').click()
  await button(page, '160').click()
  await expect(page.getByText(exam[159].prompt)).toBeVisible()
  await options(page).nth(exam[159].answer).click()
  await button(page, 'Finish').click()
  await expect(page.getByText(/157 unanswered.*1 marked as guesses/)).toBeVisible()
  await button(page, 'Keep reviewing').click()
  await button(page, '1').click()
  await expect(page.getByRole('checkbox')).toBeChecked()
  await expect(options(page).nth(exam[0].answer)).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Finish early').click()
  await button(page, 'Submit answers').click()
  await expect(page.getByText('2 / 160 correct')).toBeVisible()
  await expect(page.getByRole('link', { name: '0 reward points' })).toBeVisible()
  await expect(page.locator('main a[href^="#domain/"]')).toHaveCount(6)
  const reviews = page.locator('main details')
  await expect(reviews).toHaveCount(159)
  await expect(reviews.nth(1).locator('summary')).toContainText('2. Missed')
  await expect(reviews.nth(2).locator('summary')).toContainText('3. Skipped')
  const first = reviews.first()
  await expect(first.locator('summary')).toContainText('1. Correct · Guess')
  await first.locator('summary').click()
  await expect(first.getByText(exam[0].reason)).toBeVisible()
  await expect(first.getByRole('link', { name: 'Book p. ' + exam[0].page })).toBeVisible()
  await expect(first.getByRole('link', { name: 'Quest ' + exam[0].ref })).toBeVisible()
  await button(page, 'All questions').click()
  await expect(reviews).toHaveCount(160)
})

// Restore a learner who has cleared 40 quests and needed a retry in nine sections.
const weak = new Set(topics.slice(0, 9).map((t) => t.ref))
function almostComplete() {
  const state: State = {
    version: 1,
    completed: [],
    quests: {},
    earned: {},
    history: [],
    rewards: [],
    spent: [],
    flash: {},
    runs: {},
    reports: [],
  }
  for (const { ref, decision } of topics.slice(0, -1)) {
    state.completed.push(ref)
    state.quests[ref] = { step: 3 }
    const attempt = { ref, guess: false, at: Date.now(), retry: false, id: 'D-' + ref }
    if (weak.has(ref)) state.history.push({ ...attempt, choice: wrong(decision), correct: false })
    state.history.push({ ...attempt, correct: true, choice: decision.answer, retry: weak.has(ref) })
    const check = checks.find((q) => q.ref === ref)!
    state.history.push({ ...attempt, id: check.id, correct: true, choice: check.answer })
    state.earned[attempt.id] = 10
    state.earned[check.id] = 10
    state.earned[ref] = 25
  }
  for (let i = 1; i <= 5; i++) state.earned['domain' + i] = 100
  return Buffer.from(JSON.stringify(state))
}

test('quest 41 unlocks a 60-question final with personalized rounds and mastery at 85%', async ({
  page,
}) => {
  await page.goto('./#settings')
  page.once('dialog', (dialog) => dialog.accept())
  await page.locator('input[type=file]').setInputFiles({
    name: 'prior-progress.json',
    mimeType: 'application/json',
    buffer: almostComplete(),
  })
  await page.getByRole('link', { name: /Ultimate AI Security Challenge/ }).click()
  await expect(page.getByText('40 of 41 quests complete')).toBeVisible()
  await expect(button(page, 'Start final boss')).toHaveCount(0)
  await page.getByRole('link', { name: 'Return to dashboard' }).click()
  await page.getByRole('link', { name: 'Start quest' }).click()
  await button(page, 'Make a decision').click()
  await options(page).nth(topics.at(-1)!.decision.answer).click()
  await button(page, 'Check answer').click()
  await button(page, 'Quick check').click()
  await options(page).nth(checks.at(-1)!.answer).click()
  await button(page, 'Check answer').click()
  await button(page, 'View debrief').click()
  await page.getByRole('link', { name: 'Final boss' }).click()
  await button(page, 'Start final boss').click()
  const seen = []
  for (let n = 1; n <= 60; n++) {
    const q = await answerBossQuestion(page, n <= 51)
    seen.push(q)
    await button(page, n === 60 ? 'Finish' : 'Next').click()
    if (n === 20 || n === 40) {
      const checkpoint = page.getByRole('heading', { name: 'Checkpoint · ' + n + ' of 60' })
      await expect(checkpoint).toBeVisible()
      if (n === 20) {
        await page.getByRole('navigation').getByText('Practice').click()
        await page.getByRole('link', { name: /Ultimate AI Security Challenge.*Resume/ }).click()
      } else {
        await page.reload()
      }
      await expect(checkpoint).toBeVisible()
      await button(page, 'Continue to round ' + (n / 20 + 1)).click()
    }
  }
  expect(new Set(seen.map((q) => q.prompt)).size).toBe(60)
  for (let d = 1; d <= 6; d++) {
    expect(seen.filter((q) => q.core && q.ref.startsWith(d + '.'))).toHaveLength(4)
  }
  expect(seen.filter((q) => !q.core && weak.has(q.ref))).toHaveLength(36)
  await expect(page.getByText(/Every question has an answer/)).toBeVisible()
  await button(page, 'Submit answers').click()
  await expect(page.getByText('51 / 60 correct')).toBeVisible()
  await expect(page.getByText(/Boss defeated!.*Strong/)).toBeVisible()
  await expect(page.getByText(/24 core questions.*36 from weak sections/)).toBeVisible()
  await expect(page.locator('main details')).toHaveCount(9)
  await expect(page.getByRole('link', { name: '2945 reward points' })).toBeVisible()
  await page.getByRole('navigation').getByText('Rewards').click()
  await expect(page.locator('.badge')).toHaveCount(7)
  await expect(page.locator('.badge').filter({ hasText: 'Earned' })).toHaveCount(7)
})
