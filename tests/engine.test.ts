import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  bossBank,
  cards,
  chapter,
  chapters,
  domains,
  pdf,
  questions,
  sections,
  tests,
  topics,
} from '../src/catalog'
import {
  balance,
  band,
  dayNumber,
  finalSet,
  finish,
  fresh,
  grade,
  makeRun,
  rate,
  redeem,
  stats,
  streak,
  weakness,
  weakTopics,
  xp,
  type Attempt,
  type State,
} from '../src/engine'

const refs = topics.map((t) => t.ref)
const pad = (n: number) => String(n).padStart(3, '0')
const chapterCounts = (ids: string[]) =>
  domains.map((d) => ids.filter((id) => chapter(questions[id].ref) === d.id).length)

describe('Two-PDF course inventory', () => {
  it('maps the 41 quests, lessons and slide checks to the physical PDF pages', () => {
    expect(chapters.map((c) => c.length)).toEqual([7, 7, 7, 7, 7, 6])
    expect(domains.map((d) => d.weight)).toEqual([10, 17, 19, 18, 19, 17])
    expect(refs).toEqual(chapters.flatMap((c, d) => c.map((_, i) => `${d + 1}.${i + 1}`)))
    expect(topics.map((t) => t.book)).toEqual([
      6, 9, 13, 16, 19, 22, 25, 30, 35, 38, 41, 44, 47, 50, 54, 57, 60, 63, 66, 68, 71, 76, 79, 81,
      84, 87, 90, 93, 98, 100, 103, 105, 107, 110, 113, 122, 125, 127, 130, 132, 135,
    ])
    expect(refs.map((ref) => questions['Q-' + ref].page)).toEqual([
      12, 22, 31, 40, 50, 58, 65, 82, 92, 101, 109, 117, 126, 133, 147, 154, 162, 170, 178, 186,
      192, 205, 213, 221, 229, 237, 244, 251, 264, 272, 278, 285, 293, 300, 308, 322, 329, 336, 343,
      350, 357,
    ])
    topics.forEach((t, i) => {
      const check = questions['Q-' + t.ref]
      expect(check.source).toBe('slides')
      expect(check.ref).toBe(t.ref)
      expect(t.slide).toBeLessThan(check.page)
      expect(t.slide).toBeGreaterThan(i ? questions['Q-' + refs[i - 1]].page : 0)
      expect(t.lesson).toHaveLength(3)
      expect(
        [t.title, t.brief, t.trap, ...t.lesson.flatMap((l) => [l.title, l.text])].every((v) =>
          v.trim(),
        ),
      ).toBe(true)
      expect(t.boss.length).toBeGreaterThanOrEqual(5)
      for (const item of [t.decision, ...t.boss]) {
        expect(item.page).toBeGreaterThanOrEqual(t.book)
        expect(item.page).toBeLessThan(topics[i + 1]?.book ?? 140)
      }
    })
    expect(pdf('slides', 272)).toContain('ISC2_AI_Cert_Unofficial_Book_Slides.pdf#page=272')
    expect(pdf('book', 101)).toContain('ISC2_AI_Cert_Unofficial_Book.pdf#page=101')
  })

  it('keeps all 299 stable PDF flashcard IDs plus curated AISC cards with valid section links', () => {
    const pdfCards = cards.slice(0, 299)
    const aiscCards = cards.slice(299)
    expect(pdfCards.map((c) => c.id)).toEqual(Array.from({ length: 299 }, (_, i) => 'F-' + pad(i + 1)))
    expect(new Set(pdfCards.flatMap((c) => c.refs))).toEqual(new Set(refs))
    expect(
      pdfCards.every(
        (c) =>
          c.refs.length && c.term.trim() && c.definition.trim() && c.page >= 142 && c.page <= 155,
      ),
    ).toBe(true)
    expect(aiscCards.length).toBeGreaterThanOrEqual(100)
    expect(
      aiscCards.every(
        (c) =>
          c.id.startsWith('G-') &&
          c.refs.length > 0 &&
          c.refs.every((r) => sections[r]) &&
          c.term.trim() &&
          c.definition.trim() &&
          !!c.reference,
      ),
    ).toBe(true)
  })

  it('uses four balanced 160-question exams with the blueprint domain and key distributions', () => {
    expect(tests).toHaveLength(4)
    tests.forEach((ids, i) => {
      expect(ids).toEqual(Array.from({ length: 160 }, (_, n) => `E${i + 1}-Q${pad(n + 1)}`))
      expect(chapterCounts(ids)).toEqual([16, 27, 30, 29, 31, 27])
      expect(new Set(ids.map((id) => questions[id].ref))).toEqual(new Set(refs))
      expect(
        [0, 1, 2, 3].map((a) => ids.filter((id) => questions[id].answer === a).length),
      ).toEqual([40, 40, 40, 40])
      if (i < 2) {
        expect(
          ids.every(
            (id) => questions[id].page >= (i ? 257 : 188) && questions[id].page <= (i ? 297 : 228),
          ),
        ).toBe(true)
      } else {
        expect(
          ids.every((id) => {
            const q = questions[id]
            return q.source === 'aisc' && !!q.reference && q.wrongReasons?.filter(Boolean).length === 3
          }),
        ).toBe(true)
      }
    })
  })

  it('has distinct boss prompts and valid choices, explanations and source metadata', () => {
    expect(new Set(bossBank.map((q) => q.prompt)).size).toBe(bossBank.length)
    expect(Object.keys(questions)).toHaveLength(bossBank.length + 41 * 2 + 640)
    for (const [id, q] of Object.entries(questions)) {
      expect(sections[q.ref], id).toBeDefined()
      const isAisc =
        /^E[34]-/.test(id) || (id.startsWith('B-') && Number(id.split('-')[2]) >= 5)
      expect(q.source, id).toBe(id.startsWith('Q-') ? 'slides' : isAisc ? 'aisc' : 'book')
      expect(q.options.length, id).toBeGreaterThanOrEqual(/^(Q-|E)/.test(id) || isAisc ? 4 : 3)
      expect(new Set(q.options).size, id).toBe(q.options.length)
      expect(q.options[q.answer], id).toBeTruthy()
      if (isAisc) {
        expect(q.reference, id).toBeTruthy()
        expect(q.wrongReasons?.filter(Boolean), id).toHaveLength(3)
      }
      expect(
        [q.prompt, q.reason, ...q.options].every((v) => v.trim()),
        id,
      ).toBe(true)
    }
  })
})

function attempt(ref: string, correct = true, guess = false): Attempt {
  const id = 'D-' + ref
  const { answer, options } = questions[id]
  return {
    id,
    ref,
    correct,
    guess,
    choice: correct ? answer : (answer + 1) % options.length,
    retry: false,
    at: Date.now(),
  }
}

function complete(s: State, ref: string) {
  s.quests[ref] = { step: 1 }
  grade(s, ref, questions['D-' + ref].answer)
  s.quests[ref] = { step: 2 }
  grade(s, ref, questions['Q-' + ref].answer)
}

function submit(s: State, key: string, right: number, answered?: number) {
  const run = makeRun(s, key)
  s.runs[key] = run
  run.ids.slice(0, answered).forEach((id, i) => {
    const { answer, options } = questions[id]
    run.choices[id] = i < right ? answer : (answer + 1) % options.length
  })
  run.guesses[run.ids[0]] = true
  finish(s, key)
}

describe('Recall, progress and rewards', () => {
  it('keeps original misses in mastery and ignores repeated submissions and retries for accuracy', () => {
    const s = fresh()
    const ref = '1.1'
    const q = questions['D-' + ref]
    const quest = (s.quests[ref] = { step: 1 })
    grade(s, ref, (q.answer + 1) % q.options.length)
    grade(s, ref, q.answer)
    expect(xp(s)).toBe(0)
    expect(s.history).toHaveLength(1)
    s.quests[ref] = { ...quest, selection: undefined }
    grade(s, ref, q.answer)
    expect(xp(s)).toBe(10)
    expect(s.completed).toEqual([])
    expect(s.history[1].retry).toBe(true)
    expect(weakness(s, ref)).toBe(1)
    s.quests[ref] = { step: 2, guess: true }
    grade(s, ref, questions['Q-' + ref].answer)
    expect(s.history[2].guess).toBe(true)
    expect(stats(s.history)).toEqual({ total: 2, right: 1, score: 50 })
    expect(s.completed).toEqual([ref])
    expect(xp(s)).toBe(45)
  })

  it('earns the domain bonus exactly once and spends only available points', () => {
    const s = fresh()
    redeem(s, 'break')
    expect(s.spent).toHaveLength(0)
    for (const t of chapters[0]) complete(s, t.ref)
    complete(s, '1.1')
    expect(s.completed).toHaveLength(7)
    expect(xp(s)).toBe(7 * 45 + 100)
    redeem(s, 'break')
    redeem(s, 'film')
    expect(balance(s)).toBe(315)
    expect(xp(s)).toBe(415)
    expect(s.spent.map((r) => r.id)).toEqual(['break'])
  })

  it('maps the guide’s study bands precisely', () => {
    expect([69, 70, 84, 85].map(band)).toEqual([
      'Needs work',
      'Solid, with gaps',
      'Solid, with gaps',
      'Strong',
    ])
  })
})

describe('Study calendar', () => {
  afterEach(() => vi.useRealTimers())

  it('counts distinct local study days, keeps yesterday’s streak and preserves the best', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 2, 12, 12))
    const s = fresh()
    expect(streak(s)).toEqual({ count: 0, best: 0 })
    s.history = [6, 7, 8, 10, 11, 11].map((n) => ({
      ...attempt('2.1'),
      at: new Date(2026, 2, n, 12).getTime(),
    }))
    expect(streak(s)).toEqual({ count: 2, best: 3 })
    s.history.push(attempt('1.1'))
    expect(streak(s)).toEqual({ count: 3, best: 3 })
    vi.setSystemTime(new Date(2026, 2, 14, 12))
    expect(streak(s)).toEqual({ count: 0, best: 3 })
  })

  it('schedules missed flashcards at 1, 3, 7 days and resets on a new miss', () => {
    const s = fresh()
    const id = cards[0].id
    const intervals = [false, true, true, true, false].map((remembered) => {
      rate(s, id, remembered)
      return s.flash[id].due - dayNumber(Date.now())
    })
    expect(intervals).toEqual([1, 3, 7, 7, 1])
  })
})

describe('Adaptive challenge', () => {
  function verifySelection(s: State) {
    const result = finalSet(s)
    expect(result.ids).toHaveLength(60)
    expect(new Set(result.ids).size).toBe(60)
    expect(result.ids.every((id) => id.startsWith('B-'))).toBe(true)
    expect(chapterCounts(result.ids.filter((id) => id.endsWith('-0')))).toEqual([4, 4, 4, 4, 4, 4])
    expect(result.focus.every((id) => result.ids.includes(id) && !id.endsWith('-0'))).toBe(true)
    return result
  }

  it('unlocks after all quests without requiring any optional boss or exam', () => {
    const s = fresh()
    refs.slice(0, -1).forEach((ref) => complete(s, ref))
    expect(() => makeRun(s, 'final')).toThrow()
    complete(s, refs.at(-1)!)
    expect(makeRun(s, 'final').ids).toHaveLength(60)
  })

  it('fills every slot with no history or perfect performance', () => {
    const s = fresh()
    expect(verifySelection(s).focus).toHaveLength(0)
    s.history = refs.map((ref) => attempt(ref))
    expect(verifySelection(s).focus).toHaveLength(0)
  })

  it('ranks repeated misses ahead of guesses and forgets results outside the ten-attempt window', () => {
    const s = fresh()
    s.history = [
      attempt('1.1', true, true),
      attempt('2.1', false),
      attempt('3.1', false),
      attempt('3.1', false),
    ]
    expect(weakness(s, '1.1')).toBe(0.5)
    expect(weakTopics(s).map((t) => t.ref)).toEqual(['3.1', '2.1', '1.1'])
    s.history.push(...Array.from({ length: 10 }, () => attempt('3.1')))
    expect(weakness(s, '3.1')).toBe(0)
    expect(new Set(verifySelection(s).focus.map((id) => questions[id].ref))).toEqual(
      new Set(['1.1', '2.1']),
    )
  })

  it('uses all 36 adaptive slots on the weakest topics when enough are available', () => {
    const s = fresh()
    const weak = refs.slice(-9)
    s.history = [...weak.map((ref) => attempt(ref, false)), attempt('1.1', true, true)]
    const { focus } = verifySelection(s)
    expect(focus).toHaveLength(36)
    expect(new Set(focus.map((id) => questions[id].ref))).toEqual(new Set(weak))
  })

  it('prefers unseen core questions where a fresh alternative exists', () => {
    const s = fresh()
    s.history = domains.map((d) => ({ ...attempt(d.id + '.1'), id: 'B-' + d.id + '.1-0' }))
    const { ids } = verifySelection(s)
    expect(s.history.every((h) => !ids.includes(h.id))).toBe(true)
  })

  it('prefers unseen applied questions when ten equally weak sections compete for 36 slots', () => {
    const s = fresh()
    const seen = 'B-1.1-1'
    s.history = refs.slice(0, 10).map((ref) => attempt(ref, false))
    s.history[0].id = seen
    const { focus } = verifySelection(s)
    expect(focus).toHaveLength(36)
    expect(focus).not.toContain(seen)
  })
})

describe('Practice runs and scoring', () => {
  it('offers a ten-question boss covering each subsection of its domain', () => {
    domains.forEach((d) => {
      const { ids } = makeRun(fresh(), 'boss' + d.id)
      expect(ids).toHaveLength(10)
      expect(new Set(ids).size).toBe(10)
      expect(ids.every((id) => id.startsWith('B-'))).toBe(true)
      expect(new Set(ids.map((id) => questions[id].ref))).toEqual(
        new Set(chapters[d.id - 1].map((t) => t.ref)),
      )
    })
  })

  it('sets five minutes for a sprint and three hours for each unmodified exam', () => {
    const s = fresh()
    const sprint = makeRun(s, 'sprint')
    expect(sprint.deadline).toBe(sprint.start + 5 * 60_000)
    expect(new Set(sprint.ids).size).toBe(10)
    expect(sprint.ids.every((id) => id.startsWith('B-'))).toBe(true)
    tests.forEach((ids, i) => {
      const exam = makeRun(s, 'exam' + (i + 1))
      expect(exam.deadline).toBe(exam.start + 180 * 60_000)
      expect(exam.ids).toEqual(ids)
    })
  })

  it('scores unanswered exam items as misses and awards completion only once', () => {
    const s = fresh()
    submit(s, 'exam1', 120, 130)
    expect(s.reports[0].score).toBe(120)
    expect(s.runs.exam1).toBeUndefined()
    expect(s.history[0].guess).toBe(true)
    expect(s.history.filter((h) => h.choice === -1 && !h.correct)).toHaveLength(30)
    finish(s, 'exam1')
    expect(s.history).toHaveLength(160)
    expect(xp(s)).toBe(0)
    submit(s, 'exam1', 120)
    submit(s, 'exam1', 160)
    expect(xp(s)).toBe(250)
    expect(s.reports.map((r) => r.score)).toEqual([160, 120, 120])
  })

  it('awards each boss once at the threshold', () => {
    const s = fresh()
    s.completed = [...refs]
    submit(s, 'boss3', 8)
    submit(s, 'final', 50)
    expect(xp(s)).toBe(0)
    for (let i = 0; i < 2; i++) {
      submit(s, 'boss3', 9)
      submit(s, 'final', 51)
      expect(xp(s)).toBe(650)
    }
  })
})
