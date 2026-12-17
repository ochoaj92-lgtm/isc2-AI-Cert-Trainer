import { z } from 'zod'
import { cardById, cards, chapters, domains, questions, sections, tests, topics } from './catalog'
import { balance, fresh, type Run, type State } from './engine'

const count = z.int().nonnegative()
const timestamp = count.max(8_640_000_000_000_000)
const topic = z.string().refine((id) => Object.hasOwn(sections, id))
const card = z.string().refine((id) => Object.hasOwn(cardById, id))
const question = z.string().refine((id) => Object.hasOwn(questions, id))
const mode = z.string().regex(/^(boss[1-6]|exam[1-4]|sprint|final)$/)
const unique = (ids: string[]) => new Set(ids).size === ids.length
const validChoice = (id: string, n: number) =>
  Object.hasOwn(questions, id) && n < questions[id].options.length

const quest = z.strictObject({
  step: count.max(3),
  selection: count.optional(),
  tried: z.boolean().optional(),
  guess: z.boolean().optional(),
})
const attempt = z
  .strictObject({
    id: question,
    ref: topic,
    guess: z.boolean(),
    retry: z.boolean(),
    at: timestamp,
    choice: z.int().min(-1),
    correct: z.boolean(),
  })
  .refine(
    (a) =>
      validChoice(a.id, a.choice) &&
      questions[a.id].ref === a.ref &&
      a.correct === (questions[a.id].answer === a.choice) &&
      (a.choice >= 0 || /^(B-|E[1-4]-)/.test(a.id)),
  ) // Unanswered questions on submission use -1.

const awards = new Map<string, number>([
  ['exam1', 250],
  ['exam2', 250],
  ['exam3', 250],
  ['exam4', 250],
  ['final', 500],
])
for (const { ref } of topics) {
  awards.set('D-' + ref, 10)
  awards.set('Q-' + ref, 10)
  awards.set(ref, 25)
}
for (const { id } of domains) {
  awards.set('domain' + id, 100)
  awards.set('boss' + id, 150)
}
const reward = z.strictObject({
  id: z.union([z.enum(['break', 'snack', 'film']), z.uuid()]),
  cost: z.int().positive().max(100000),
  name: z.string().trim().min(1).max(50),
})

function validRun({ ids, key, index, choices, guesses, deadline, focus }: Run) {
  const selected = new Set(ids)
  if (
    index >= ids.length ||
    selected.size !== ids.length ||
    (key !== 'final' && focus !== undefined) ||
    Object.keys(guesses).some((id) => !selected.has(id)) ||
    Object.entries(choices).some(([id, n]) => !selected.has(id) || !validChoice(id, n))
  )
    return false
  if (key.startsWith('exam')) {
    const expected = tests[Number(key.at(-1)) - 1]
    return (
      deadline !== undefined &&
      !!expected &&
      ids.length === expected.length &&
      ids.every((id, i) => id === expected[i])
    )
  }
  if (!ids.every((id) => id.startsWith('B-') && Object.hasOwn(questions, id))) return false
  if (key === 'final') {
    const core = ids.filter((id) => id.endsWith('-0'))
    return (
      ids.length === 60 &&
      domains.every((d) => core.filter((id) => id.startsWith('B-' + d.id + '.')).length === 4) &&
      !!focus &&
      focus.every((id) => selected.has(id) && !id.endsWith('-0'))
    )
  }
  if (ids.length !== 10) return false
  if (key === 'sprint') return deadline !== undefined
  const chapter = chapters[Number(key.at(-1)) - 1]
  const refs = new Set(ids.map((id) => questions[id].ref))
  return !!chapter && refs.size === chapter.length && chapter.every((t) => refs.has(t.ref))
}

const run = z
  .strictObject({
    key: mode,
    ids: z.array(question).min(1).max(160),
    choices: z.record(question, count),
    guesses: z.record(question, z.boolean()),
    index: count,
    start: timestamp,
    deadline: timestamp.optional(),
    pause: z.boolean().optional(),
    end: timestamp.optional(),
    score: count.optional(),
    focus: z.array(question).max(36).refine(unique).optional(),
  })
  .refine(validRun)
const active = z
  .record(mode, run)
  .refine((runs) =>
    Object.entries(runs).every(
      ([key, r]) => key === r.key && r.score === undefined && r.end === undefined,
    ),
  )
const report = run.refine(
  (r) =>
    r.end !== undefined &&
    r.score ===
      r.ids.filter((id) => Object.hasOwn(questions, id) && r.choices[id] === questions[id].answer)
        .length,
)

const deck = z
  .strictObject({
    filter: z.union([topic, z.enum(['all', 'new', 'due', '1', '2', '3', '4', '5', '6'])]),
    ids: z.array(card).min(1).max(cards.length).refine(unique),
    index: count,
    revealed: z.boolean(),
  })
  .refine((d) => d.index < d.ids.length)
const pairs = z
  .strictObject({
    left: z.array(card).length(4).refine(unique),
    right: z.array(card).length(4).refine(unique),
    done: z.array(card).max(4).refine(unique),
    wrong: count,
    start: timestamp,
  })
  .refine((p) => [...p.right, ...p.done].every((id) => p.left.includes(id)))

const backup = z
  .strictObject({
    version: z.literal(1),
    practiceDays: z.array(count).optional(),
    briefings: z.record(topic, z.strictObject({
      time:z.number().nonnegative().max(3600),
      answer:count.max(1).optional(),
      checkpoint:z.boolean().optional(),
      labs:z.array(count.max(3)).max(4).optional(),
      finished:z.boolean().optional(),
    })).optional(),
    last: topic.optional(),
    completed: z.array(topic).max(topics.length).refine(unique),
    quests: z
      .record(topic, quest)
      .refine((quests) =>
        Object.entries(quests).every(
          ([ref, q]) =>
            q.selection === undefined ||
            validChoice((q.step === 1 ? 'D-' : 'Q-') + ref, q.selection),
        ),
      ),
    history: z.array(attempt),
    runs: active,
    reports: z.array(report),
    earned: z
      .record(z.string(), count)
      .refine((xs) => Object.entries(xs).every(([k, n]) => awards.get(k) === n)),
    rewards: z.array(reward).refine((items) => unique(items.map((item) => item.id))),
    spent: z.array(reward.extend({ at: timestamp })),
    flash: z.record(card, z.strictObject({ due: count, stage: count.max(2) })),
    deck: deck.optional(),
    pairs: pairs.optional(),
    matchBest: count.optional(),
  })
  .refine((s) => balance(s) >= 0 && (!s.runs.final || s.completed.length === topics.length))

export function parseBackup(raw: string): State {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw, (key, value) => {
      // Reject unsafe keys before record parsing can silently drop them.
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') throw Error()
      return value
    })
  } catch {
    throw Error('Choose a valid JSON progress backup.')
  }
  const result = backup.safeParse(parsed)
  if (!result.success)
    throw Error('This progress backup is invalid or from an unsupported version.')
  return result.data
}

const store = 'progress'
const profile = 'current'

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('isc2-ai-cert-trainer', 1)
    let blocked = false
    request.onupgradeneeded = () => request.result.createObjectStore(store)
    request.onblocked = () => {
      blocked = true
      reject(Error('Close other trainer tabs and try again.'))
    }
    request.onerror = () => reject(request.error)
    request.onsuccess = () => (blocked ? request.result.close() : resolve(request.result))
  })
}

async function access(snapshot?: string) {
  const db = await openDatabase()
  try {
    return await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(store, snapshot === undefined ? 'readonly' : 'readwrite')
      const records = tx.objectStore(store)
      const request = snapshot === undefined ? records.get(profile) : records.put(snapshot, profile)
      // A successful put request can still be rolled back before commit.
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

let pending = Promise.resolve()
let latestValidSeq = 0

export async function load(): Promise<State> {
  await pending
  const raw = await access().catch((cause) => {
    throw Error('Could not access saved progress in this browser.', { cause })
  })
  if (raw === undefined) return fresh()
  if (typeof raw !== 'string') throw Error('Saved progress is unreadable.')
  return parseBackup(raw)
}

export async function save(state: State): Promise<void> {
  // Snapshot now so a later UI update can't mutate a queued write.
  const snapshot = JSON.stringify(state)
  let seq = 0
  let invalid: unknown
  try {
    parseBackup(snapshot) // Never overwrite a readable profile with an invalid one.
    seq = ++latestValidSeq
  } catch (err) {
    invalid = err
  }
  const write = pending.then(async () => {
    if (invalid !== undefined) throw invalid
    if (seq === latestValidSeq) await access(snapshot)
  })
  pending = write.catch(() => {}) // Later saves can recover after a failed transaction.
  try {
    await write
  } catch (cause) {
    throw Error('Could not save progress. Export a backup before closing this tab.', { cause })
  }
}
