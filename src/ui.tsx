import { createContext, useContext, type CSSProperties, type ReactNode } from 'react'
import {
  Activity,
  ArrowLeft,
  BrainCircuit,
  Check,
  Database,
  ExternalLink,
  Fingerprint,
  Radar,
  Scale,
  type LucideIcon,
} from 'lucide-react'
import { domains, pdf, type Question } from './catalog'
import { type State, type Update } from './engine'

export type Store = {
  s: State
  update: Update
  replace: (data: State) => void
  notice: (message: string) => void
}
export const Context = createContext<Store>(null!)
export const useStore = () => useContext(Context)
export const go = (path: string) => {
  window.location.hash = path
}
export const accent = (color: string) => ({ '--accent': color }) as CSSProperties
export const code = (i: number) => String(i).padStart(2, '0')
export const icons = [BrainCircuit, Scale, Database, Fingerprint, Activity, Radar]
export function Sigil({ n, icon: Icon = icons[n - 1] }: { n: number; icon?: LucideIcon }) {
  return (
    <span className="sigil" style={accent(domains[n - 1].color)}>
      <svg fill="none" viewBox="0 0 64 70" aria-hidden="true">
        <path
          d="M28 3Q32 1 36 3L59 16Q62 18 62 22V48Q62 52 59 54L36 67Q32 69 28 67L5 54Q2 52 2 48V22Q2 18 5 16Z"
          fill="currentColor"
          fillOpacity=".09"
          stroke="currentColor"
          strokeOpacity=".53"
          strokeWidth="1.4"
        />
        <path d="M5 26v-6l18-10M59 44v6L41 60" stroke="currentColor" strokeWidth="1.8" />
      </svg>
      <Icon className="symbol" strokeWidth={1.65} />
    </span>
  )
}
export function Back({ to = '', children = 'Dashboard' }: { to?: string; children?: ReactNode }) {
  return (
    <a className="back" href={'#' + to}>
      <ArrowLeft />
      {children}
    </a>
  )
}
export function Title({
  title,
  kicker,
  children,
}: {
  title: string
  kicker?: string
  children?: ReactNode
}) {
  return (
    <div className="page-title">
      {kicker && <div className="kicker">{kicker}</div>}
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}
export function Source({
  source = 'book',
  page,
  reference,
}: {
  source?: string
  page: number
  reference?: string
}) {
  if (source === 'aisc' || reference)
    return <span className="source">{reference || 'ISC2 AISC 2026'}</span>
  return (
    <a className="source" target="_blank" rel="noreferrer" href={pdf(source, page)}>
      {source === 'slides' ? 'Slides' : 'Book'} p. {page} <ExternalLink size={13} />
    </a>
  )
}
export function Options({
  q,
  value,
  onPick,
  reveal = false,
}: {
  q: Question
  value?: number
  onPick?: (i: number) => void
  reveal?: boolean
}) {
  return (
    <div className="options">
      {q.options.map((o, i) => {
        const answer = reveal && q.answer === i
        return (
          <button
            type="button"
            key={i}
            disabled={!onPick}
            aria-pressed={i === value}
            className={
              'option ' + (answer ? 'right' : value === i ? (reveal ? 'wrong' : 'picked') : '')
            }
            onClick={() => onPick?.(i)}
          >
            <span>{answer ? <Check size={17} /> : String.fromCharCode(65 + i)}</span>
            {o}
          </button>
        )
      })}
    </div>
  )
}
export function Guess({ checked, set }: { checked?: boolean; set: (v: boolean) => void }) {
  return (
    <label className="row guess">
      <input type="checkbox" checked={!!checked} onChange={(e) => set(e.target.checked)} /> I’m
      guessing
    </label>
  )
}
export function Emptystate({ children }: { children: ReactNode }) {
  return <div className="panel pad muted">{children}</div>
}
