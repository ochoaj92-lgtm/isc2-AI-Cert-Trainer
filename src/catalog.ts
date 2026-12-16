import d1 from './data/d1.json'
import d2 from './data/d2.json'
import d3 from './data/d3.json'
import d4 from './data/d4.json'
import d5 from './data/d5.json'
import d6 from './data/d6.json'
import deck from './data/cards.json'
import aiscCards from './data/aisc_cards.json'
import exams from './data/exams.json'
import aiscExams from './data/aisc_exams.json'
import aiscBoss from './data/aisc_boss.json'
import checks from './data/checks.json'

export type Item = {
  prompt: string
  options: string[]
  answer: number
  reason: string
  page: number
  wrongReasons?: (string | null)[]
  reference?: string
  difficulty?: 'easy' | 'moderate' | 'challenging'
}
export type Card = {
  id: string
  term: string
  definition: string
  refs: string[]
  page: number
  reference?: string
}
export type Question = Item & { id: string; ref: string; source: string }
export type Section = {
  ref: string
  title: string
  book: number
  slide: number
  brief: string
  lesson: { title: string; text: string }[]
  trap: string
  decision: Item
  boss: Item[]
}
export const domains = [
  'AI Concepts and Security Fundamentals',
  'AI Governance, Ethics, Risk, and Compliance',
  'AI Data Management, Privacy, and Model Security',
  'Secure AI Architecture, Engineering, and IAM',
  'Secure AI Operations and Incident Response',
  'AI Threats, Testing, and Lifecycle Management',
].map((name, i) => ({
  id: i + 1,
  name,
  weight: [10, 17, 19, 18, 19, 17][i],
  color: ['#42e2c2', '#ac96ff', '#66b4ff', '#ffb860', '#fa88b1', '#63dcf4'][i],
}))
export const chapters: Section[][] = [d1, d2, d3, d4, d5, d6]
export const topics = chapters.flat()
export const sections: Record<string, Section> = Object.fromEntries(topics.map((s) => [s.ref, s]))
export const cards: Card[] = [...deck, ...aiscCards]
export const cardById: Record<string, Card> = Object.fromEntries(cards.map((c) => [c.id, c]))
const pdfBossBank: Question[] = topics.flatMap((s) =>
  s.boss.map((q, i) => ({ ...q, ref: s.ref, source: 'book', id: 'B-' + s.ref + '-' + i })),
)
export const bossBank: Question[] = [...pdfBossBank, ...(aiscBoss as Question[])]
const allExams: Question[] = [...exams, ...(aiscExams as Question[])]
export const questions: Record<string, Question> = Object.fromEntries(
  [
    ...allExams,
    ...checks,
    ...bossBank,
    ...topics.map((s) => ({ ...s.decision, id: 'D-' + s.ref, ref: s.ref, source: 'book' })),
  ].map((q) => [q.id, q]),
)
export const tests = [1, 2, 3, 4].map((i) =>
  allExams.filter((q) => q.id.startsWith('E' + i + '-')).map((q) => q.id),
)
export const pdf = (source: string, page = 1) =>
  import.meta.env.BASE_URL +
  'ISC2_AI_Cert_Unofficial_Book' +
  (source === 'slides' ? '_Slides' : '') +
  '.pdf#page=' +
  page
export const chapter = (ref: string) => Number(ref[0])
