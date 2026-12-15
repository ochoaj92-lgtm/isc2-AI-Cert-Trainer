import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  CircleCheck,
  Clock3,
  Crosshair,
  Flame,
  LayoutGrid,
  List,
  LockKeyhole,
  Milestone,
  RotateCcw,
  Swords,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import { chapters, domains, questions, topics, sections, chapter, type Section } from './catalog'
import {
  dayNumber,
  xp,
  grade,
  stats,
  weakTopics,
  percentage,
  band,
  streak,
  modeName,
} from './engine'
import { Back, Sigil, Title, Source, Options, Guess, accent, code, useStore } from './ui'
import { Emblem } from './Emblem'

function Ring({ pct }: { pct: number }) {
  return (
    <div className="progress-ring">
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <circle
          cx="64"
          cy="64"
          r="59"
          pathLength="120"
          strokeDasharray=".5 1.5"
          stroke="#416070"
          strokeWidth="4"
        />
        <circle cx="64" cy="64" r="49" stroke="#233341" strokeWidth="8" />
        <circle
          cx="64"
          cy="64"
          r="49"
          stroke="var(--mint)"
          strokeWidth="8"
          pathLength="100"
          strokeDasharray={pct + ' 100'}
          strokeLinecap="round"
          transform="rotate(-90 64 64)"
        />
      </svg>
      <strong>{pct}%</strong>
      <span>Complete</span>
    </div>
  )
}
function Summary() {
  const { s } = useStore()
  const level = 1 + Math.floor(xp(s) / 500),
    sum = stats(s.history)
  return (
    <a className="panel summary" href="#progress">
      <div className="between">
        <h2>Your progress</h2>
        <ChevronRight className="quiet" size={19} />
      </div>
      <div className="summary-body">
        <Ring pct={percentage(s.completed.length, topics.length)} />
        <div className="stats">
          <div>
            <CircleCheck className="mint" />
            Quests{' '}
            <b>
              {s.completed.length} <span>/ 41</span>
            </b>
          </div>
          <div>
            <Target className="violet" />
            Accuracy <b>{sum.total ? sum.score + '%' : '—'}</b>
          </div>
          <div>
            <Award className="gold" />
            Badges{' '}
            <b>
              {domains.filter((d) => s.earned['domain' + d.id]).length + Number(!!s.earned.final)}{' '}
              <span>/ 7</span>
            </b>
          </div>
        </div>
      </div>
      <div className="between small level">
        <span className="row">
          <Zap size={16} fill="currentColor" /> Level {level}
        </span>
        <span>{xp(s) % 500} / 500 XP</span>
      </div>
      <div className="track">
        <div style={{ width: (xp(s) % 500) / 5 + '%' }} />
      </div>
    </a>
  )
}
export function FinalBanner() {
  const { s } = useStore()
  const locked = s.completed.length !== 41
  return (
    <a href="#run/final" className="panel final-banner row" style={accent('#b999ff')}>
      <Sigil n={2} icon={locked ? LockKeyhole : Trophy} />
      <div>
        <div className="kicker">Final boss</div>
        <h3>Ultimate AI Security Challenge</h3>
        <p>
          {locked
            ? 'Complete all 41 quests to unlock your personalized 60-question challenge.'
            : 'Take on 60 questions tailored to your progress.'}
        </p>
      </div>
      <span className="row ml-auto violet">
        {locked ? s.completed.length + ' / 41' : s.runs.final ? 'Resume' : 'Start'}
        <ChevronRight size={18} />
      </span>
    </a>
  )
}
export function Dashboard() {
  const { s } = useStore()
  const [list, setList] = useState(false)
  const last = s.last && !s.completed.includes(s.last) ? sections[s.last] : null
  const next = last || topics.find((t) => !s.completed.includes(t.ref))
  const active = next && s.quests[next.ref]
  const due = Object.values(s.flash).filter((c) => c.due <= dayNumber(Date.now())).length
  const focus = weakTopics(s)[0]
  const run = Object.values(s.runs).sort((a, b) => b.start - a.start)[0]
  return (
    <>
      <section className="overview">
        <div className="panel hero">
          <Emblem />
          <div className="mission">
            <div className="kicker row">
              <Crosshair size={17} />
              {next ? 'Current quest' : 'Final boss'}
              {next && <span className="quest-number">{next.ref}</span>}
            </div>
            <h1>{next ? next.title : 'Ultimate AI Security Challenge'}</h1>
            <p>
              {next
                ? 'Domain ' + chapter(next.ref) + ' · ' + domains[chapter(next.ref) - 1].name
                : 'All 41 quests complete. Put your knowledge to the test.'}
            </p>
            <a className="btn" href={next ? '#quest/' + next.ref : '#run/final'}>
              {next ? (active ? 'Continue quest' : 'Start quest') : 'Final challenge'}
              <ArrowRight />
            </a>
          </div>
        </div>
        <Summary />
      </section>
      {(run || due > 0 || focus) && (
        <div className="panel divided mt-4">
          {run && (
            <a className="line row" href={'#run/' + run.key}>
              <Clock3 className="gold" />
              <b>
                {run.deadline && Date.now() >= run.deadline ? 'View results' : 'Resume'} ·{' '}
                {modeName(run.key)}
              </b>
              <span className="ml-auto quiet">
                {Object.keys(run.choices).length} / {run.ids.length}
              </span>
              <ChevronRight />
            </a>
          )}
          {due > 0 && (
            <a className="line row" href="#flash/due">
              <BookOpen className="mint" />
              {due} {due === 1 ? 'flashcard' : 'flashcards'} due today
              <ChevronRight className="ml-auto" />
            </a>
          )}
          {focus && (
            <a className="line row" href={'#quest/' + focus.ref}>
              <Brain className="violet" />
              Recommended review · {focus.ref} {focus.title}
              <ChevronRight className="ml-auto" />
            </a>
          )}
        </div>
      )}
      <div className="between domain-header">
        <h2>Learning domains</h2>
        <div className="segmented">
          <button aria-label="Grid view" aria-pressed={!list} onClick={() => setList(false)}>
            <LayoutGrid />
          </button>
          <button aria-label="List view" aria-pressed={list} onClick={() => setList(true)}>
            <List />
          </button>
        </div>
      </div>
      <div className={'domains ' + (list ? 'list' : '')}>
        {domains.map(({ id, name, color, weight }) => {
          const entries = chapters[id - 1],
            done = entries.filter((t) => s.completed.includes(t.ref)).length
          const st = stats(s.history.filter((x) => chapter(x.ref) === id))
          return (
            <a key={id} href={'#domain/' + id} className="panel domain-card" style={accent(color)}>
              <div className="domain-top row">
                <Sigil n={id} />
                <div>
                  <div className="kicker">Domain {code(id)}</div>
                  <div className="weight">{weight}% exam weight</div>
                </div>
                <ChevronRight className="ml-auto" size={19} />
              </div>
              <h3>{name}</h3>
              <div className="domain-foot">
                <div className="between">
                  <span>
                    {done} / {entries.length} quests
                  </span>
                  <span>
                    {st.total ? st.score + '% accuracy' : percentage(done, entries.length) + '%'}
                  </span>
                </div>
                <div className="segments">
                  {entries.map((t) => (
                    <div className={s.completed.includes(t.ref) ? 'filled' : ''} key={t.ref} />
                  ))}
                </div>
              </div>
            </a>
          )
        })}
      </div>
      <FinalBanner />
    </>
  )
}

export function Domain({ n }: { n: number }) {
  const { s } = useStore()
  const d = domains[n - 1],
    list = chapters[n - 1],
    st = stats(s.history.filter((h) => chapter(h.ref) === n))
  return (
    <div className="narrow" style={accent(d.color)}>
      <Back />
      <div className="row domain-title">
        <Sigil n={n} />
        <Title title={d.name} kicker={'Domain ' + code(n) + ' · ' + d.weight + '% exam weight'}>
          {list.filter((t) => s.completed.includes(t.ref)).length} of {list.length} quests complete
          {st.total ? ' · ' + st.score + '% first-try accuracy' : ''}
        </Title>
      </div>
      <div className="panel divided">
        {list.map((t) => {
          const done = s.completed.includes(t.ref),
            active = !!s.quests[t.ref]
          const Icon = done ? CheckCircle2 : active ? Clock3 : Circle
          return (
            <a href={'#quest/' + t.ref} key={t.ref} className="row line">
              <Icon className={done || active ? 'tinted' : 'quiet'} />
              <span className="mono tinted">{t.ref}</span>
              <b>{t.title}</b>
              <span className="quiet ml-auto sm:block hidden">
                {done ? 'Review' : active ? 'Resume' : 'Start'}
              </span>
              <ChevronRight className="quiet" />
            </a>
          )
        })}
      </div>
      <div className="row wraprow mt-6">
        <a className="btn secondary" href={'#flash/' + n}>
          <BookOpen />
          Domain flashcards
        </a>
        <a className="btn" href={'#run/boss' + n}>
          <Swords />
          {s.runs['boss' + n] ? 'Resume' : 'Optional'} domain boss
        </a>
      </div>
    </div>
  )
}

export function Quest({ topic: t }: { topic: Section }) {
  const { s, update, notice } = useStore()
  const ref = t.ref,
    n = chapter(ref),
    progress = s.quests[ref] ?? { step: 0 },
    step = progress.step
  const [picked, pick] = useState<number>()
  const done = s.completed.includes(ref)
  const [briefing, readAgain] = useState(false)
  const q = questions[(step === 1 ? 'D-' : 'Q-') + ref]
  const checked = progress.selection !== undefined,
    correct = checked && progress.selection === q.answer
  const next =
    topics.slice(topics.indexOf(t) + 1).find((x) => !s.completed.includes(x.ref)) ||
    topics.find((x) => !s.completed.includes(x.ref))
  useEffect(() => {
    update((data) => {
      data.last = ref
      data.quests[ref] ??= { step: 0 }
    })
  }, [ref])
  function change(step: number, retry = false) {
    update((d) => {
      d.quests[ref] = { step, tried: retry }
    })
    pick(undefined)
    readAgain(false)
    window.scrollTo(0, 0)
  }
  function submit() {
    if (picked === undefined) return
    update((d) => grade(d, ref, picked))
    if (picked === q.answer && !s.earned[q.id]) {
      const domain =
        step === 2 && chapters[n - 1].every((x) => x.ref === ref || s.completed.includes(x.ref))
      notice(
        domain
          ? 'Domain cleared! Badge earned · +135 XP'
          : step === 2
            ? 'Quest complete · +35 XP'
            : 'Good decision · +10 XP',
      )
    }
  }
  return (
    <div className="narrow" style={accent(domains[n - 1].color)}>
      <Back to={'domain/' + n}>Domain {n}</Back>
      <Title title={t.title} kicker={'Quest ' + ref + (done ? ' · Complete' : '')} />
      <div className="steps">
        {['Briefing', 'Decision', 'Quick check', 'Debrief'].map((l, i) => (
          <div key={l} className={step >= i ? 'on' : ''}>
            {step > i ? <Check size={16} /> : i + 1} {l}
          </div>
        ))}
      </div>
      {step === 0 || briefing ? (
        <article className="panel pad stack">
          <div className="callout">
            <div className="kicker row">
              <Milestone size={17} />
              Victor’s mission
            </div>
            <p>{t.brief}</p>
          </div>
          {t.lesson.map((l) => (
            <div key={l.title}>
              <h3>{l.title}</h3>
              <p>{l.text}</p>
            </div>
          ))}
          <div className="between wraprow">
            <div className="row">
              <Source page={t.book} />
              <Source source="slides" page={t.slide} />
            </div>
            <button className="btn" onClick={() => (briefing ? readAgain(false) : change(1))}>
              {briefing ? 'Return' : 'Make a decision'}
              <ArrowRight />
            </button>
          </div>
        </article>
      ) : step < 3 ? (
        <article className="panel pad stack">
          <div className="between">
            <div className="kicker">{step === 1 ? 'What would you do?' : 'Quick check'}</div>
            <button className="link" onClick={() => readAgain(true)}>
              View lesson
            </button>
          </div>
          <h2>{q.prompt}</h2>
          <Options
            q={q}
            value={progress.selection ?? picked}
            reveal={correct}
            onPick={checked ? undefined : pick}
          />
          {checked ? (
            <>
              <div role="status" className={'callout ' + (correct ? '' : 'caution')}>
                <b>
                  {correct
                    ? step === 1
                      ? 'Correct. Here’s what Victor did.'
                      : 'Correct. Quest complete!'
                    : 'Take another look'}
                </b>
                <p>{q.reason}</p>
                <Source source={q.source} page={q.page} />
              </div>
              <button
                className="btn self-end"
                onClick={() => change(correct ? step + 1 : step, !correct)}
              >
                {correct ? (step === 1 ? 'Quick check' : 'View debrief') : 'Try again'}
                <ArrowRight />
              </button>
            </>
          ) : (
            <div className="between wraprow">
              <Guess
                checked={progress.guess}
                set={(v) =>
                  update((d) => {
                    d.quests[ref].guess = v
                  })
                }
              />
              <button className="btn" disabled={picked === undefined} onClick={submit}>
                Check answer
                <ChevronRight />
              </button>
            </div>
          )}
        </article>
      ) : (
        <article className="panel pad stack">
          <h2 className="row mint">
            <CircleCheck />
            Quest complete
          </h2>
          <div>
            <button className="link mb-4" onClick={() => readAgain(true)}>
              Review lesson
            </button>
            <h3>Exam trap</h3>
            <p>{t.trap}</p>
          </div>
          <div className="row wraprow">
            <Source page={t.book} />
            <Source source="slides" page={t.slide} />
            <a href={'#flash/' + ref} className="link">
              Review flashcards
            </a>
          </div>
          <div className="between wraprow">
            <button className="btn secondary" onClick={() => change(0)}>
              <RotateCcw />
              Replay quest
            </button>
            <a className="btn" href={next ? '#quest/' + next.ref : '#run/final'}>
              {next ? 'Next quest · ' + next.ref : 'Final boss'}
              <ArrowRight />
            </a>
          </div>
        </article>
      )}
    </div>
  )
}
export function Progress() {
  const { s } = useStore()
  const weak = weakTopics(s),
    first = stats(s.history),
    days = streak(s)
  const metrics = [
    [Target, 'First-try accuracy', first.total ? first.score + '%' : '—'],
    [Flame, 'Streak · best ' + days.best, days.count + (days.count === 1 ? ' day' : ' days')],
    [Zap, 'Lifetime XP', xp(s)],
  ] as const
  return (
    <div className="narrow">
      <Title title="Your progress" kicker={s.completed.length + ' of 41 quests complete'}>
        Accuracy counts first attempts. A correct retry clears a quest while the original miss still
        informs your review.
      </Title>
      <div className="three">
        {metrics.map(([Icon, l, v]) => (
          <div key={l} className="panel mini">
            <Icon />
            <strong>{v}</strong>
            <span>{l}</span>
          </div>
        ))}
      </div>
      <h2 className="subtitle">Domain mastery</h2>
      <div className="panel divided">
        {domains.map((d) => {
          const a = stats(s.history.filter((h) => chapter(h.ref) === d.id))
          return (
            <a key={d.id} href={'#domain/' + d.id} className="row line" style={accent(d.color)}>
              <b className="tinted">{code(d.id)}</b>
              {d.name}
              <span className="ml-auto text-right quiet">
                {a.total ? a.score + '% · ' + band(a.score) : 'Unrated'}
              </span>
            </a>
          )
        })}
      </div>
      <h2 className="subtitle">Focus next</h2>
      <div className="panel divided">
        {weak.length ? (
          weak.map((t) => (
            <div className="line row" key={t.ref}>
              <Brain className="violet" />
              <a className="link" href={'#quest/' + t.ref}>
                {t.ref} · {t.title}
              </a>
              <a href={'#flash/' + t.ref} className="ml-auto quiet">
                Flashcards
              </a>
            </div>
          ))
        ) : (
          <p className="pad">Missed answers and guesses will appear here as you study.</p>
        )}
      </div>
      <h2 className="subtitle">Challenge history</h2>
      <div className="panel divided">
        {s.reports.length ? (
          s.reports.map((r, i) => (
            <a href={'#report/' + i} key={r.start} className="line row">
              <Trophy className="gold" />
              <b>{modeName(r.key)}</b>
              <span className="quiet">{new Date(r.end!).toLocaleDateString()}</span>
              <span className="ml-auto">
                {r.score} / {r.ids.length}
              </span>
              <ChevronRight />
            </a>
          ))
        ) : (
          <p className="pad">
            Your completed challenges will appear here.{' '}
            <a className="link" href="#practice">
              Explore practice
            </a>
          </p>
        )}
      </div>
    </div>
  )
}
