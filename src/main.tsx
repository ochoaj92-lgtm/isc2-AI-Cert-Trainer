import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef } from 'react'
import {
  LayoutDashboard,
  Gamepad2,
  Gift,
  BookOpen,
  Settings2,
  Flame,
  Coins,
  X,
  ChartNoAxesCombined,
} from 'lucide-react'
import { Context } from './ui'
import { load, save } from './storage'
import { balance, streak, fresh, type State, type Update } from './engine'
import { Dashboard, Domain, Quest, Progress } from './Learn'
import { Practice, Challenge, Report } from './Practice'
import { Flash, Match, Rewards, Library, Settings } from './Extras'
import { sections } from './catalog'
import './styles.css'

const links = [
  ['', 'Dashboard', LayoutDashboard],
  ['practice', 'Practice', Gamepad2],
  ['progress', 'Progress', ChartNoAxesCombined],
  ['rewards', 'Rewards', Gift],
  ['library', 'Library', BookOpen],
] as const
const route = () => location.hash.slice(1)
function App({ initial, problem }: { initial: State; problem: string }) {
  const [path, navigate] = useState(route),
    [warning, warn] = useState(problem)
  const [s, render] = useState(initial),
    latest = useRef(s),
    [message, toast] = useState('')
  const timer = useRef<number>(0)
  function notice(text: string) {
    toast(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => toast(''), 3400)
  }
  function replace(data: State) {
    latest.current = data
    render(data)
    if (!warning)
      save(data).catch(() =>
        warn('Saving is unavailable. Export a backup under Settings before closing this tab.'),
      )
  }
  const update: Update = (f) => {
    const data = structuredClone(latest.current)
    f(data)
    replace(data)
  }
  useEffect(() => {
    const change = () => {
      navigate(route())
      window.scrollTo(0, 0)
      document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true })
    }
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  const [view, id] = path.split('/')
  const active = ['domain', 'quest'].includes(view)
    ? ''
    : ['run', 'report', 'flash', 'match'].includes(view)
      ? 'practice'
      : view
  const days = streak(s).count
  return (
    <Context.Provider value={{ s, update, notice, replace }}>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <header>
        <div className="wrap bar">
          <a href="#" className="brand">
            <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" />
            <span>
              AI Security <b>Trainer</b>
            </span>
          </a>
          <nav>
            {links.map(([href, label, Icon]) => (
              <a key={href} href={'#' + href} aria-current={href === active ? 'page' : undefined}>
                <Icon />
                {label}
              </a>
            ))}
          </nav>
          <div className="utilities">
            <a href="#progress" title="Study streak" aria-label={days + ' day streak'}>
              <Flame className="fire" />
              {days}
            </a>
            <a href="#rewards" title="Reward points" aria-label={balance(s) + ' reward points'}>
              <Coins className="gold" />
              {balance(s).toLocaleString()}
            </a>
            <a className="settings" aria-label="Settings and backups" href="#settings">
              <Settings2 />
            </a>
          </div>
        </div>
      </header>
      {warning && (
        <div role="alert" className="warning">
          {warning}
        </div>
      )}
      <main id="main" tabIndex={-1} key={path} className="wrap">
        {view === 'domain' && /^[1-6]$/.test(id) ? (
          <Domain n={Number(id)} />
        ) : view === 'quest' && Object.hasOwn(sections, id) ? (
          <Quest topic={sections[id]} />
        ) : view === 'practice' ? (
          <Practice />
        ) : view === 'progress' ? (
          <Progress />
        ) : view === 'rewards' ? (
          <Rewards />
        ) : view === 'library' ? (
          <Library />
        ) : view === 'settings' ? (
          <Settings />
        ) : view === 'flash' ? (
          <Flash filter={id} />
        ) : view === 'match' ? (
          <Match />
        ) : view === 'run' && /^(boss[1-6]|exam[1-4]|sprint|final)$/.test(id) ? (
          <Challenge mode={id} />
        ) : view === 'report' && s.reports[Number(id)] ? (
          <Report run={s.reports[Number(id)]} />
        ) : (
          <Dashboard />
        )}
      </main>
      <footer className="wrap">
        <span>Unofficial ISC2 AI Security study companion</span>
        <a href="#library">Sources &amp; attribution</a>
      </footer>
      <div className="toast-region" role="status">
        {message && (
          <div className="toast">
            {message}
            <button onClick={() => toast('')} aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        )}
      </div>
    </Context.Provider>
  )
}
async function start() {
  let initial: State,
    problem = ''
  try {
    initial = await load()
  } catch {
    initial = fresh()
    problem =
      'Browser storage could not be opened. Progress is temporary. Export a backup under Settings before leaving.'
  }
  createRoot(document.getElementById('root')!).render(<App initial={initial} problem={problem} />)
}
start()
