import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  FileCheck2,
  Flag,
  Layers3,
  Link2,
  LockKeyhole,
  RotateCcw,
  Swords,
  Timer,
  Trophy,
} from 'lucide-react'
import { cards, domains, questions, sections, chapter } from './catalog'
import { finish, makeRun, modeName, percentage, band, type Run } from './engine'
import { Back, Title, Source, Options, Guess, go, accent, useStore } from './ui'
import { FinalBanner } from './Learn'

function clock(seconds: number) {
  const fmt = (n: number) => String(n).padStart(2, '0')
  return (
    (seconds >= 3600 ? Math.floor(seconds / 3600) + ':' : '') +
    fmt(Math.floor(seconds / 60) % 60) +
    ':' +
    fmt(seconds % 60)
  )
}
function Best({ mode }: { mode: string }) {
  const { s } = useStore()
  const best = s.reports
    .filter((r) => r.key === mode)
    .sort((a, b) => b.score! - a.score! || a.end! - a.start - (b.end! - b.start))[0]
  if (s.runs[mode]) return <>Resume · {Object.keys(s.runs[mode].choices).length} answered</>
  return best ? (
    <>
      Best · {best.score} / {best.ids.length}
      {mode === 'sprint'
        ? ' in ' + clock(Math.min(300, Math.ceil((best.end! - best.start) / 1000)))
        : ''}
    </>
  ) : (
    <>Start</>
  )
}
export function Practice() {
  const { s } = useStore()
  return (
    <>
      <Title title="Practice" kicker="Training room">
        Warm up with a short round or put a full domain to the test.
      </Title>
      <div className="three">
        <a className="panel pad game" href="#flash">
          <Layers3 className="mint" />
          <h3>Flashcard arena</h3>
          <p>{cards.length} cards · Spaced review</p>
          <strong>
            {s.deck ? 'Resume deck' : 'Choose a deck'} <ArrowRight />
          </strong>
        </a>
        <a className="panel pad game" href="#match">
          <Link2 className="violet" />
          <h3>Matching challenge</h3>
          <p>Match four terms and definitions.</p>
          <strong>
            {s.pairs ? 'View round' : 'Play a round'} <ArrowRight />
          </strong>
        </a>
        <a className="panel pad game" href="#run/sprint">
          <Timer className="gold" />
          <h3>Timed sprint</h3>
          <p>10 questions · 5 minutes</p>
          <strong>
            <Best mode="sprint" /> <ArrowRight />
          </strong>
        </a>
      </div>
      <h2 className="subtitle">Practice exams</h2>
      <div className="panel divided">
        {[
          [1, 'Recall and scenarios'],
          [2, 'Advanced judgment'],
          [3, 'AISC standard scenarios · Moderate'],
          [4, 'AISC architecture & SecOps · Challenging'],
        ].map(([i, desc]) => (
          <a key={i} href={'#run/exam' + i} className="row line">
            <FileCheck2 className="mint" />
            <div>
              <b>Practice exam {i}</b>
              <p>
                {desc} · 160 questions · 3 hours
              </p>
            </div>
            <span className="ml-auto quiet">
              <Best mode={'exam' + i} />
            </span>
            <ChevronRight />
          </a>
        ))}
      </div>
      <h2 className="subtitle">Optional domain bosses</h2>
      <div className="panel divided">
        {domains.map((d) => (
          <a key={d.id} className="row line" href={'#run/boss' + d.id} style={accent(d.color)}>
            <Swords className="tinted" />
            <div>
              <b>Domain {d.id}</b>
              <p>{d.name}</p>
            </div>
            <span className="ml-auto quiet">
              <Best mode={'boss' + d.id} />
            </span>
            <ChevronRight />
          </a>
        ))}
      </div>
      <FinalBanner />
    </>
  )
}
export function Challenge({ mode }: { mode: string }) {
  const { s, update } = useStore()
  const run = s.runs[mode]
  const [now, time] = useState(Date.now)
  const [confirming, confirmSubmit] = useState(false)
  const submit = () => {
    update((d) => finish(d, mode))
    go('report/0')
  }
  useEffect(() => {
    if (!run?.deadline) return
    const tick = () => {
      time(Date.now())
      if (Date.now() >= run.deadline!) {
        clearInterval(timer)
        submit()
      }
    }
    const timer = setInterval(tick, 500)
    tick()
    return () => clearInterval(timer)
  }, [run?.deadline])
  const isFinal = mode === 'final',
    exam = mode.startsWith('exam'),
    sprint = mode === 'sprint'
  const locked = isFinal && s.completed.length < 41
  const title = modeName(mode)
  if (!run)
    return (
      <div className="narrow">
        <Back to="practice">Practice</Back>
        <Title
          title={title}
          kicker={
            isFinal
              ? 'Ultimate AI Security Challenge'
              : exam
                ? 'Exam simulator'
                : sprint
                  ? 'Practice'
                  : 'Optional challenge'
          }
        />
        <article className="panel pad stack">
          {locked ? (
            <>
              <LockKeyhole className="violet" size={36} />
              <h2>{s.completed.length} of 41 quests complete</h2>
              <p>
                Finish each quest to unlock the final boss. Domain bosses and practice exams are
                optional.
              </p>
              <a className="btn self-start" href="#">
                Return to dashboard <ArrowRight />
              </a>
            </>
          ) : (
            <>
              <h2>
                {exam
                  ? '160 questions · 3 hours'
                  : sprint
                    ? '10 questions · 5 minutes'
                    : isFinal
                      ? '60 questions · 3 rounds'
                      : '10 questions · Untimed'}
              </h2>
              {isFinal ? (
                <p>
                  Four core questions per domain and 36 questions tailored to your mistakes and
                  guesses. When there are few misses, related topics and domain weights fill the
                  remaining slots. Breaks are available every 20 questions. Earn the mastery badge
                  with 51 correct.
                </p>
              ) : exam ? (
                <p>
                  {mode === 'exam1'
                    ? 'Start with recall and short scenarios.'
                    : mode === 'exam2'
                      ? 'Apply judgment to more complex scenarios.'
                      : mode === 'exam3'
                        ? 'Apply ISC2 AISC 2026 standards across core and moderate scenarios.'
                        : 'Tackle challenging AISC architecture, governance, and SecOps scenarios.'}{' '}
                  Work independently, without notes. Answer every question to earn 250 points on
                  your first complete attempt.
                </p>
              ) : sprint ? (
                <p>
                  Answer as many as you can before the timer expires. Beat your personal best for
                  accuracy, then speed.
                </p>
              ) : (
                <p>
                  {domains[Number(mode.at(-1)) - 1].name}. This challenge covers all sections. Get 9
                  correct to clear it and earn 150 points the first time.
                </p>
              )}
              <div className="callout">
                <b>Mark any guesses for review.</b>
                <p>
                  See explanations after submission. Unanswered questions count as misses.{' '}
                  {sprint || exam
                    ? 'The timer keeps running even if you leave.'
                    : 'You can leave and resume at any time.'}
                </p>
              </div>
              <button
                className="btn self-start"
                onClick={() => {
                  time(Date.now())
                  update((d) => {
                    d.runs[mode] = makeRun(d, mode)
                  })
                }}
              >
                Start {title.toLowerCase()} <ArrowRight />
              </button>
            </>
          )}
        </article>
      </div>
    )
  const { ids, index, choices, guesses } = run,
    id = ids[index],
    q = questions[id]
  const empty = ids.length - Object.keys(choices).length,
    last = index === ids.length - 1
  const move = (to: number, allowBreak = false) => {
    update((d) => {
      const r = d.runs[mode]
      r.index = to
      r.pause = allowBreak && isFinal && to > 0 && to % 20 === 0
    })
    confirmSubmit(false)
    window.scrollTo(0, 0)
  }
  const timeLeft = Math.max(0, Math.ceil(((run.deadline || 0) - now) / 1000))
  return (
    <div className="narrow">
      <div className="between">
        <Back to="practice">Practice</Back>
        {!!run.deadline && (
          <b className={'row mono ' + (timeLeft < 60 ? 'red' : 'mint')}>
            <Clock3 size={18} />
            {clock(timeLeft)}
          </b>
        )}
      </div>
      <div className="between mb-4">
        <h2>{title}</h2>
        <span className="quiet mono">
          {index + 1} / {ids.length}
        </span>
      </div>
      <div className="track mb-6">
        <div style={{ width: (100 * (ids.length - empty)) / ids.length + '%' }} />
      </div>
      {run.pause ? (
        <div className="panel pad stack">
          <h2>Checkpoint · {index} of 60</h2>
          <p>Your answers are saved. Take a break or continue to the next round.</p>
          <button className="btn self-start" onClick={() => move(index)}>
            Continue to round {index / 20 + 1} <ArrowRight />
          </button>
        </div>
      ) : confirming ? (
        <div className="panel pad stack">
          <h2>Submit your answers?</h2>
          <p>
            {empty
              ? empty + ' unanswered. These will count as missed.'
              : 'Every question has an answer.'}{' '}
            {Object.values(guesses).filter(Boolean).length} marked as guesses.
          </p>
          <div className="between wraprow">
            <button className="btn secondary" onClick={() => confirmSubmit(false)}>
              Keep reviewing
            </button>
            <button className="btn" onClick={submit}>
              Submit answers <Check />
            </button>
          </div>
        </div>
      ) : (
        <div className="panel pad stack">
          <h2 className="question">{q.prompt}</h2>
          <Options
            q={q}
            value={choices[id]}
            onPick={(v) =>
              update((d) => {
                d.runs[mode].choices[id] = v
              })
            }
          />
          <Guess
            checked={guesses[id]}
            set={(v) =>
              update((d) => {
                d.runs[mode].guesses[id] = v
              })
            }
          />
          <div className="between wraprow">
            <button
              className="btn secondary"
              disabled={index === 0}
              onClick={() => move(index - 1)}
            >
              <ArrowLeft />
              Previous
            </button>
            <button
              className="btn"
              onClick={() => (last ? confirmSubmit(true) : move(index + 1, true))}
            >
              {last ? 'Finish' : choices[id] === undefined ? 'Skip' : 'Next'}
              <ArrowRight />
            </button>
          </div>
        </div>
      )}
      {!run.pause && (
        <details className="panel pad mt-4">
          <summary>Review answers · {empty} remaining</summary>
          <p>Highlighted numbers are answered. Flags indicate guesses.</p>
          <div className="navigator">
            {ids.map((qid, i) => (
              <button
                key={qid}
                className={choices[qid] !== undefined ? 'answered' : ''}
                onClick={() => move(i)}
              >
                {i + 1}
                {guesses[qid] && <Flag size={12} />}
              </button>
            ))}
          </div>
          <button
            className="btn secondary"
            onClick={() => {
              confirmSubmit(true)
              window.scrollTo(0, 0)
            }}
          >
            Finish early
          </button>
        </details>
      )}
    </div>
  )
}

export function Report({ run: r }: { run: Run }) {
  const [reviewAll, showAll] = useState(false)
  const score = percentage(r.score!, r.ids.length)
  const missed = r.ids.filter((id) => r.choices[id] !== questions[id].answer || r.guesses[id])
  const refs = [...new Set(missed.map((id) => questions[id].ref))].sort(
    (a, b) => chapter(a) - chapter(b),
  )
  const boss = r.key === 'final' || r.key.startsWith('boss')
  return (
    <div className="narrow">
      <Back to="progress">Progress</Back>
      <Title title={modeName(r.key) + ' results'} kicker={new Date(r.end!).toLocaleDateString()} />
      <div className="panel pad stack">
        <div className="row">
          <Trophy className="gold" size={32} />
          <h1>{score}%</h1>
          <b>
            {r.score} / {r.ids.length} correct
          </b>
        </div>
        <h3>
          {boss ? (score >= 85 ? 'Boss defeated!' : 'Keep practicing') + ' · ' : ''}
          {band(score)}
        </h3>
        <p>
          {score >= 85
            ? 'Review your flashcards weekly.'
            : score >= 70
              ? 'Revisit the sections you missed and practice their flashcards.'
              : 'Review the lessons and exam traps for your weakest domains before trying again.'}{' '}
          These scores are study guidance only.
        </p>
        {r.focus && (
          <p>
            24 core questions · {r.focus.length} from weak sections · {36 - r.focus.length}{' '}
            additional review questions
          </p>
        )}
        <div className="row wraprow">
          <a className="btn" href={'#run/' + r.key}>
            <RotateCcw />
            Try again
          </a>
          <a className="btn secondary" href="#practice">
            Practice
          </a>
        </div>
      </div>
      <h2 className="subtitle">Domain scores</h2>
      <div className="panel divided">
        {domains.map((d) => {
          const group = r.ids.filter((id) => chapter(questions[id].ref) === d.id)
          if (!group.length) return null
          const right = group.filter((id) => questions[id].answer === r.choices[id]).length
          const pct = percentage(right, group.length)
          return (
            <a href={'#domain/' + d.id} key={d.id} className="line row">
              <b>Domain {d.id}</b>
              <span>
                {right} / {group.length}
              </span>
              <span className="quiet ml-auto">
                {pct}% · {band(pct)}
              </span>
            </a>
          )
        })}
      </div>
      {!!refs.length && (
        <>
          <h2 className="subtitle">Recommended review</h2>
          <div className="panel divided">
            {refs.map((ref) => (
              <div className="row line" key={ref}>
                <a href={'#quest/' + ref} className="link">
                  {ref} · {sections[ref].title}
                </a>
                <a className="ml-auto quiet" href={'#flash/' + ref}>
                  Flashcards
                </a>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="between subtitle wraprow">
        <h2>Answer review</h2>
        <button className="link" onClick={() => showAll(!reviewAll)}>
          {reviewAll ? 'Misses and guesses' : 'All questions'}
        </button>
      </div>
      {!reviewAll && !missed.length && <p>No misses or guesses this round.</p>}
      {(reviewAll ? r.ids : missed).map((id) => {
        const q = questions[id]
        return (
          <details key={id} className="panel pad mb-3">
            <summary>
              <span className={q.answer === r.choices[id] ? 'mint' : 'red'}>
                {r.ids.indexOf(id) + 1}.{' '}
                {r.choices[id] === undefined
                  ? 'Skipped'
                  : q.answer === r.choices[id]
                    ? 'Correct'
                    : 'Missed'}
                {r.guesses[id] ? ' · Guess' : ''}
              </span>{' '}
              · {q.prompt}
            </summary>
            <div className="my-4">
              <Options q={q} value={r.choices[id]} reveal />
            </div>
            <div className="between wraprow mb-2">
              {q.difficulty && <span className="diff-badge">{q.difficulty}</span>}
            </div>
            <p>{q.reason}</p>
            {q.wrongReasons?.some(Boolean) && (
              <div className="wrong-reasons">
                <b>Why other options fail</b>
                <ul>
                  {q.wrongReasons.map((wr, oi) =>
                    wr ? (
                      <li key={oi} className={r.choices[id] === oi ? 'picked-wrong' : undefined}>
                        <span className="mono">{String.fromCharCode(65 + oi)}.</span> {wr}
                      </li>
                    ) : null,
                  )}
                </ul>
              </div>
            )}
            <div className="row wraprow mt-4">
              <Source source={q.source} page={q.page} reference={q.reference} />
              <a href={'#quest/' + q.ref} className="link">
                Quest {q.ref}
              </a>
            </div>
          </details>
        )
      })}
    </div>
  )
}
