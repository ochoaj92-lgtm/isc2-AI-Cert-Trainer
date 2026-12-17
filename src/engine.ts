import {
  bossBank,
  questions,
  topics,
  chapter,
  chapters,
  domains,
  tests,
  type Question,
} from './catalog'

export type Attempt = {
  id: string
  ref: string
  correct: boolean
  guess: boolean
  retry: boolean
  at: number
  choice: number
}
export type Quest = { step: number; selection?: number; tried?: boolean; guess?: boolean }
export type Run = {
  key: string
  ids: string[]
  choices: Record<string, number>
  guesses: Record<string, boolean>
  index: number
  start: number
  deadline?: number
  pause?: boolean
  end?: number
  score?: number
  focus?: string[]
}
export type Reward = { id: string; name: string; cost: number }
export type State = {
  version: 1
  practiceDays?: number[]
  briefings?: Record<string, { time:number; answer?:number; checkpoint?:boolean; labs?:number[]; finished?:boolean }>
  quests: Record<string, Quest>
  last?: string
  completed: string[]
  history: Attempt[]
  earned: Record<string, number>
  rewards: Reward[]
  spent: (Reward & { at: number })[]
  runs: Record<string, Run>
  reports: Run[]
  flash: Record<string, { due: number; stage: number }>
  deck?: { ids: string[]; index: number; filter: string; revealed: boolean }
  pairs?: { left: string[]; right: string[]; done: string[]; wrong: number; start: number }
  matchBest?: number
}
export type Update = (f: (data: State) => void) => void
export const fresh = (): State => ({
  version: 1,
  quests: {},
  completed: [],
  history: [],
  earned: {},
  spent: [],
  runs: {},
  reports: [],
  flash: {},
  rewards: [
    { id: 'break', name: '15-minute game break', cost: 100 },
    { id: 'snack', name: 'Favorite snack', cost: 200 },
    { id: 'film', name: 'Movie night', cost: 500 },
  ],
})
export const xp = (s: State) => Object.values(s.earned).reduce((a, b) => a + b, 0)
export const balance = (s: State) => xp(s) - s.spent.reduce((a, b) => a + b.cost, 0)
export function redeem(s: State, id: string) {
  const reward = s.rewards.find((r) => r.id === id)
  if (reward && reward.cost <= balance(s)) s.spent.unshift({ ...reward, at: Date.now() })
}
export function shuffle<T>(xs: T[]): T[] {
  const result = xs.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function grade(s: State, ref: string, choice: number) {
  const quest = s.quests[ref]
  if (!quest || quest.selection !== undefined || ![1, 2].includes(quest.step)) return
  const id = (quest.step === 1 ? 'D-' : 'Q-') + ref
  const correct = questions[id].answer === choice
  s.history.push({
    id,
    ref,
    correct,
    choice,
    retry: !!quest.tried,
    guess: !!quest.guess,
    at: Date.now(),
  })
  quest.selection = choice
  quest.tried = true
  if (!correct) return
  s.earned[id] = 10
  if (quest.step === 2 && !s.completed.includes(ref)) {
    s.completed.push(ref)
    s.earned[ref] = 25
    if (chapters[chapter(ref) - 1].every((t) => s.completed.includes(t.ref)))
      s.earned['domain' + chapter(ref)] = 100
  }
}
export function percentage(n: number, total: number) {
  return total ? Math.floor((100 * n) / total) : 0
}
export function band(score: number) {
  return score >= 85 ? 'Strong' : score >= 70 ? 'Solid, with gaps' : 'Needs work'
}
export function stats(a: Attempt[]) {
  const graded = a.filter((x) => !x.retry)
  const right = graded.filter((x) => x.correct).length
  return { right, total: graded.length, score: percentage(right, graded.length) }
}
export function dayNumber(date: number) {
  const d = new Date(date)
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
}
export function recordPractice(s: State) {
  const days = (s.practiceDays ??= [])
  const today = dayNumber(Date.now())
  if (!days.includes(today)) days.push(today)
}
export function streak(s: State) {
  const days = new Set([
    ...(s.practiceDays ?? []),
    ...s.history.filter((x) => x.choice >= 0).map((x) => dayNumber(x.at)),
  ])
  let now = dayNumber(Date.now()),
    count = 0,
    best = 0
  if (!days.has(now)) now--
  while (days.has(now - count)) count++
  for (const day of days)
    if (!days.has(day - 1)) {
      let n = 1
      while (days.has(day + n)) n++
      best = Math.max(best, n)
    }
  return { count, best }
}
export function rate(s: State, id: string, remembered: boolean) {
  recordPractice(s)
  const stage = remembered ? Math.min(2, (s.flash[id]?.stage ?? 1) + 1) : 0
  s.flash[id] = { stage, due: dayNumber(Date.now()) + [1, 3, 7][stage] }
}
export function weakness(s: State, ref: string) {
  const recent = s.history.filter((h) => !h.retry && h.ref === ref).slice(-10)
  const misses = recent.filter((h) => !h.correct).length
  const guesses = recent.filter((h) => h.correct && h.guess).length
  return recent.length
    ? (misses + 0.5 * guesses) / recent.length + Math.max(0, misses - 1) * 0.1
    : 0
}
export const weakTopics = (s: State) =>
  topics
    .map((t) => ({ ...t, risk: weakness(s, t.ref) }))
    .filter((t) => t.risk > 0)
    .sort((a, b) => b.risk - a.risk)
function preferred(s: State) {
  const used = new Map<string, number>()
  for (const a of s.history) used.set(a.id, a.at)
  return (pool: Question[]) =>
    shuffle(pool).sort((a, b) => (used.get(a.id) ?? 0) - (used.get(b.id) ?? 0))
}
// Reserve a separate core pool. Never draw from either practice exam.
export function finalSet(s: State) {
  const order = preferred(s)
  const core = domains.flatMap((d) =>
    order(bossBank.filter((q) => chapter(q.ref) === d.id && q.id.endsWith('-0'))).slice(0, 4),
  )
  const applied = order(bossBank.filter((q) => !q.id.endsWith('-0')))
  const weak = weakTopics(s)
  const byRef = new Map<string, Question[]>()
  for (const q of applied) {
    let list = byRef.get(q.ref)
    if (!list) byRef.set(q.ref, (list = []))
    list.push(q)
  }
  // Interleave equal-risk weak sections round-robin while keeping unseen questions first in each section.
  const selection: Question[] = []
  let i = 0
  while (i < weak.length && selection.length < 36) {
    const tierRisk = weak[i].risk
    const tierRefs: string[] = []
    while (i < weak.length && weak[i].risk === tierRisk) tierRefs.push(weak[i++].ref)
    let progressed = true
    while (progressed && selection.length < 36) {
      progressed = false
      for (const r of tierRefs) {
        if (selection.length >= 36) break
        const nextQ = byRef.get(r)?.shift()
        if (nextQ) {
          selection.push(nextQ)
          progressed = true
        }
      }
    }
  }
  const focus = selection.map((q) => q.id)
  const related = new Set(weak.map((t) => chapter(t.ref)))
  const remaining = applied.filter((q) => !selection.includes(q))
  const count = domains.map(() => 0)
  while (selection.length < 36) {
    // Weighted round-robin with extra weight for domains related to misses.
    const priority = (i: number) =>
      (domains[i].weight * (related.has(i + 1) ? 2 : 1)) / (1 + count[i])
    const next = domains
      .map((d) => d.id - 1)
      .filter((i) => remaining.some((q) => chapter(q.ref) === i + 1))
      .sort((a, b) => priority(b) - priority(a))[0]
    count[next]++
    selection.push(
      remaining.splice(
        remaining.findIndex((q) => chapter(q.ref) === next + 1),
        1,
      )[0],
    )
  }
  return { ids: shuffle([...core, ...selection]).map((q) => q.id), focus }
}
export function makeRun(s: State, key: string): Run {
  const start = Date.now()
  let ids: string[] = [],
    deadline: number | undefined,
    focus: string[] | undefined
  const order = preferred(s)
  if (key === 'final') {
    if (s.completed.length !== topics.length) throw Error('Complete every quest first.')
    ;({ ids, focus } = finalSet(s))
  } else if (key === 'sprint') {
    ids = order(bossBank)
      .slice(0, 10)
      .map((q) => q.id)
    deadline = start + 300000
  } else if (key.startsWith('exam')) {
    ids = tests[Number(key.at(-1)) - 1]
    deadline = start + 10800000
  } else {
    const domain = Number(key.at(-1))
    const pool = order(bossBank.filter((q) => chapter(q.ref) === domain))
    const first = chapters[domain - 1].map((t) => pool.find((q) => q.ref === t.ref)!)
    ids = shuffle([
      ...first,
      ...pool.filter((q) => !first.includes(q)).slice(0, 10 - first.length),
    ]).map((q) => q.id)
  }
  return { key, ids, index: 0, choices: {}, guesses: {}, start, deadline, focus }
}
export function finish(s: State, key: string) {
  const run = s.runs[key]
  if (!run) return
  const end = Date.now()
  let score = 0
  for (const id of run.ids) {
    const q = questions[id],
      choice = run.choices[id] ?? -1,
      correct = choice === q.answer
    if (correct) score++
    s.history.push({
      id,
      ref: q.ref,
      correct,
      choice,
      at: end,
      guess: !!run.guesses[id],
      retry: false,
    })
  }
  if (key.startsWith('exam') && Object.keys(run.choices).length === run.ids.length)
    s.earned[key] = 250
  if (key.startsWith('boss') && score >= 9) s.earned[key] = 150
  if (key === 'final' && score >= 51) s.earned[key] = 500
  s.reports.unshift({ ...run, score, end })
  delete s.runs[key]
}
export const modeName = (key: string) =>
  key === 'sprint'
    ? 'Timed sprint'
    : key === 'final'
      ? 'Final boss'
      : key.startsWith('exam')
        ? 'Practice exam ' + key.at(-1)
        : 'Domain ' + key.at(-1) + ' boss'
