import { IDBFactory } from 'fake-indexeddb'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cards, questions, topics } from '../src/catalog'
import { finish, fresh, grade, makeRun, rate, redeem } from '../src/engine'
import { load, parseBackup, save } from '../src/storage'

const restore = (state: unknown) => parseBackup(JSON.stringify(state))
const left = cards.slice(0, 4).map((c) => c.id)
const deck = { filter: 'all', ids: left, index: 1, revealed: true }
const pairs = { left, right: [...left].reverse(), done: [left[1]], wrong: 2, start: Date.now() }

describe('progress backups', () => {
  it('round-trips real graded quests, active and finished runs, cards, and rewards', () => {
    const s = fresh()
    for (const { ref } of topics) {
      s.last = ref
      s.quests[ref] = { step: 1 }
      grade(s, ref, questions['D-' + ref].answer)
      s.quests[ref] = { step: 2, guess: true }
      grade(s, ref, questions['Q-' + ref].answer)
    }
    s.deck = deck
    s.pairs = pairs
    s.matchBest = 21
    rate(s, left[0], false)
    s.rewards.push({ name: 'Stretch break', id: crypto.randomUUID(), cost: 25 })
    redeem(s, 'break')
    const modes = [
      'boss1',
      'boss2',
      'boss3',
      'boss4',
      'boss5',
      'boss6',
      'sprint',
      'exam1',
      'exam2',
      'final',
    ]
    for (const key of modes) {
      const run = makeRun(s, key)
      run.index = run.ids.length - 1
      run.guesses[run.ids[0]] = true
      run.choices[run.ids[0]] = questions[run.ids[0]].answer
      s.runs[key] = run
    }
    expect(restore(s)).toEqual(s)
    for (const key of modes) finish(s, key)
    expect(restore(s)).toEqual(s)
  })

  it('rejects malformed JSON and inherited or unsafe keys', () => {
    expect(() => parseBackup('{')).toThrow()
    for (const key of ['__proto__', 'prototype', 'constructor', 'toString']) {
      expect(() => restore({ ...fresh(), quests: { [key]: { step: 0 } } })).toThrow()
      expect(() => restore({ ...fresh(), last: key })).toThrow()
    }
  })

  it.each([
    { version: 2 },
    { extra: true },
    { history: {} },
    { history: [{ id: 'D-1.1' }] },
    { completed: ['1.1', '1.1'] },
    { completed: ['6.7'] },
    { last: '0.1' },
    { quests: { '1.1': { step: 4 } } },
    { quests: { '1.1': { step: 1, selection: 20 } } },
    { earned: { unknown: 10 } },
    { earned: { final: 10000 } },
    { rewards: [null] },
    { rewards: [{ id: 'snack', name: '  ', cost: 1 }] },
    { spent: [{ ...fresh().rewards[0], at: 2 }] },
    { deck: { ...deck, filter: 'unknown' } },
    { deck: { ...deck, index: left.length } },
    { flash: { 'F-001': { stage: 3, due: 0 } } },
    { flash: { 'F-300': { stage: 1, due: 0 } } },
    { pairs: { ...pairs, done: ['F-010'] } },
    { pairs: { ...pairs, right: left.slice(1) } },
  ])('rejects invalid profile data %#', (patch) => {
    expect(() => restore({ ...fresh(), ...patch })).toThrow()
  })

  it('verifies attempts and report scores against their exact catalog questions', () => {
    const s = fresh()
    s.runs.sprint = makeRun(s, 'sprint')
    finish(s, 'sprint')
    const attempt = s.history[0]
    for (const patch of [{ id: 'B-0.0-0' }, { ref: '0.1' }, { correct: true }, { choice: 99 }]) {
      expect(() => restore({ ...s, history: [{ ...attempt, ...patch }] })).toThrow()
    }
    s.reports[0].score = 1
    expect(() => restore(s)).toThrow()
  })

  it.each(['boss1', 'sprint', 'exam1', 'final'])(
    'checks %s length, IDs, cursor, and responses',
    (key) => {
      const s = fresh()
      s.completed = topics.map((t) => t.ref)
      const run = makeRun(s, key)
      for (const patch of [
        { key: 'exam2' },
        { index: run.ids.length },
        { ids: run.ids.slice(1) },
        { ids: [run.ids[1], ...run.ids.slice(1)] },
        { ids: ['D-1.1', ...run.ids.slice(1)] },
        { choices: { [run.ids[0]]: 10 } },
        { guesses: { 'D-1.1': true } },
        { focus: ['D-1.1'] },
      ]) {
        s.runs[key] = { ...run, ...patch }
        expect(() => restore(s)).toThrow()
      }
    },
  )
})

describe('browser storage', () => {
  beforeEach(() => {
    vi.stubGlobal('indexedDB', new IDBFactory())
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('creates a new profile, snapshots queued saves in order, and waits for the last commit', async () => {
    const s = await load()
    expect(s).toEqual(fresh())
    const writes = topics.map((t) => {
      s.last = t.ref
      return save(s)
    })
    s.last = undefined
    expect((await load()).last).toBe(topics.at(-1)!.ref)
    await Promise.all(writes)
  })

  it('preserves the prior record on invalid input and recovers on the next write', async () => {
    await save({ ...fresh(), last: '1.1' })
    await expect(save({ ...fresh(), last: 'invalid' })).rejects.toThrow()
    expect((await load()).last).toBe('1.1')
    await save({ ...fresh(), last: '2.2' })
    expect((await load()).last).toBe('2.2')
  })

  it('reports unavailable storage and allows retry', async () => {
    vi.stubGlobal('indexedDB', undefined)
    await expect(load()).rejects.toThrow(/access/i)
    await expect(save(fresh())).rejects.toThrow(/save/i)
    vi.stubGlobal('indexedDB', new IDBFactory())
    await expect(save(fresh())).resolves.toBeUndefined()
  })
})
