import { useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  Check,
  Coins,
  Download,
  ExternalLink,
  Gift,
  MonitorPlay,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Upload,
} from 'lucide-react'
import { cardById, cards, domains, sections, pdf } from './catalog'
import { balance, xp, fresh, shuffle, rate, dayNumber, redeem, recordPractice } from './engine'
import { parseBackup } from './storage'
import { useStore, Back, Title, Source, Sigil, go } from './ui'

export function Flash({ filter }: { filter?: string }) {
  const { s, update } = useStore()
  const valid =
    filter && (filter === 'due' || /^[1-6]$/.test(filter) || Object.hasOwn(sections, filter))
      ? filter
      : 'all'
  const [choice, choose] = useState(valid)
  const [showSetup, setup] = useState(!!filter && s.deck?.filter !== valid)
  const [finished, complete] = useState(false)
  const due = cards.filter((c) => s.flash[c.id]?.due <= dayNumber(Date.now()))
  const pool =
    choice === 'due'
      ? due
      : cards.filter(
          (c, i) =>
            choice === 'all' ||
            (choice === 'new' ? i < 40 : c.refs.some((ref) => ref === choice || ref[0] === choice)),
        )
  const deck = s.deck
  function mark(ok: boolean) {
    if (!deck) return
    const done = deck.index === deck.ids.length - 1
    update((d) => {
      rate(d, deck.ids[deck.index], ok)
      if (done) delete d.deck
      else {
        d.deck!.index++
        d.deck!.revealed = false
      }
    })
    if (done) complete(true)
  }
  return (
    <div className="narrow">
      <Back to="practice">Practice</Back>
      <Title title="Flashcard arena" kicker={'Study deck · ' + cards.length + ' cards'}>
        Recall the definition before revealing it. Missed cards return after one day, then three and
        seven days as you improve.
      </Title>
      {deck && !showSetup ? (
        <div className="stack">
          <div className="between">
            <span className="mono quiet">
              {deck.index + 1} / {deck.ids.length}
            </span>
            <button className="link" onClick={() => setup(true)}>
              Change deck
            </button>
          </div>
          <div className="track">
            <div style={{ width: (100 * deck.index) / deck.ids.length + '%' }} />
          </div>
          <div className="panel flash stack">
            <div className="kicker">{deck.ids[deck.index]}</div>
            <h1>{cardById[deck.ids[deck.index]].term}</h1>
            {deck.revealed ? (
              <>
                <p>{cardById[deck.ids[deck.index]].definition}</p>
                <div className="row wraprow justify-center">
                  <Source page={cardById[deck.ids[deck.index]].page} reference={cardById[deck.ids[deck.index]].reference} />
                  {cardById[deck.ids[deck.index]].refs.map((ref) => (
                    <a key={ref} href={'#quest/' + ref} className="link">
                      Quest {ref}
                    </a>
                  ))}
                </div>
                <div className="row wraprow justify-center">
                  <button className="btn secondary" onClick={() => mark(false)}>
                    Review again
                  </button>
                  <button className="btn" onClick={() => mark(true)}>
                    Got it <Check />
                  </button>
                </div>
              </>
            ) : (
              <button
                className="btn self-center"
                onClick={() =>
                  update((d) => {
                    d.deck!.revealed = true
                  })
                }
              >
                Reveal definition
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="panel pad stack">
          {finished && <h2 className="mint">Deck complete!</h2>}
          <div className="between wraprow">
            <h3>Choose a deck</h3>
            <span className="quiet">
              {Object.keys(s.flash).length} reviewed · {due.length} due
            </span>
          </div>
          <select
            className="input"
            aria-label="Choose a deck"
            value={choice}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="all">All cards</option>
            <option value="due">Due for review</option>
            <option value="new">New vocabulary</option>
            {domains.map((d) => (
              <optgroup key={d.id} label={'Domain ' + d.id}>
                <option value={d.id}>All of Domain {d.id}</option>
                {Object.values(sections)
                  .filter((t) => t.ref[0] === String(d.id))
                  .map((t) => (
                    <option key={t.ref} value={t.ref}>
                      {t.ref} · {t.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          {!pool.length && (
            <p>No cards are due right now. Choose another deck to keep practicing.</p>
          )}
          <div className="between wraprow">
            {deck && (
              <button className="btn secondary" onClick={() => setup(false)}>
                Resume current deck
              </button>
            )}
            <button
              className="btn"
              disabled={!pool.length}
              onClick={() => {
                if (deck && !confirm('Replace this round? Your card ratings will be kept.')) return
                update((d) => {
                  d.deck = {
                    filter: choice,
                    ids: shuffle(pool.map((c) => c.id)),
                    index: 0,
                    revealed: false,
                  }
                })
                setup(false)
                complete(false)
              }}
            >
              Study {pool.length} {pool.length === 1 ? 'card' : 'cards'} <ArrowRight />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
export function Match() {
  const { s, update } = useStore()
  const [selected, select] = useState(''),
    [response, message] = useState('')
  const pairs = s.pairs
  function play() {
    const left = shuffle(cards)
      .slice(0, 4)
      .map((c) => c.id)
    update((d) => {
      d.pairs = { left, right: shuffle(left), done: [], start: Date.now(), wrong: 0 }
    })
    select('')
    message('')
  }
  function tryMatch(id: string) {
    const correct = selected === id
    update((d) => {
      const p = d.pairs!
      if (correct) {
        recordPractice(d)
        p.done.push(id)
        if (p.done.length === 4) {
          const seconds = Math.max(1, Math.ceil((Date.now() - p.start) / 1000)) + 5 * p.wrong
          d.matchBest = Math.min(seconds, d.matchBest ?? Infinity)
        }
      } else p.wrong++
    })
    message(correct ? 'Correct match!' : 'Try a different pairing.')
    select('')
  }
  return (
    <div className="narrow">
      <Back to="practice">Practice</Back>
      <Title
        title="Matching challenge"
        kicker={s.matchBest ? 'Best time · ' + s.matchBest + 's' : 'Chapter 7'}
      >
        Choose a term, then its definition. Each miss adds five seconds to your time.
      </Title>
      {!pairs || pairs.done.length === 4 ? (
        <div className="panel pad stack">
          {pairs && (
            <>
              <h2 className="row mint">
                <Trophy />
                All four matched
              </h2>
              <p>
                {pairs.wrong} misses · Best time {s.matchBest}s
              </p>
              {pairs.left.map((id) => (
                <div key={id}>
                  <b>{cardById[id].term}</b>
                  <p>{cardById[id].definition}</p>
                  <Source page={cardById[id].page} />
                </div>
              ))}
            </>
          )}
          <button className="btn self-start" onClick={play}>
            {pairs ? 'Play again' : 'Start round'}
            <ArrowRight />
          </button>
        </div>
      ) : (
        <>
          <div className="between mb-4">
            <b>{pairs.done.length} / 4 pairs</b>
            <span className="quiet" role="status">
              {response || 'Select a term'}
            </span>
          </div>
          <div className="match">
            {pairs.left.map((id, i) => {
              const to = pairs.right[i]
              return (
                <div key={id} className="contents">
                  <button
                    className={'panel pair ' + (selected === id ? 'picked' : '')}
                    aria-pressed={selected === id}
                    disabled={pairs.done.includes(id)}
                    onClick={() => select(id)}
                  >
                    {pairs.done.includes(id) && '✓ '}
                    {cardById[id].term}
                  </button>
                  <button
                    className="panel pair"
                    aria-disabled={!selected}
                    disabled={pairs.done.includes(to)}
                    onClick={() => (selected ? tryMatch(to) : message('Select a term first.'))}
                  >
                    {pairs.done.includes(to) && '✓ '}
                    {cardById[to].definition}
                  </button>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

export function Rewards() {
  const { s, update, notice } = useStore()
  const [name, setName] = useState(''),
    [cost, setCost] = useState('100')
  const available = balance(s)
  return (
    <div className="narrow">
      <Title
        title="Rewards"
        kicker={'Level ' + (1 + Math.floor(xp(s) / 500)) + ' · ' + xp(s) + ' lifetime XP'}
      >
        Earn a point for each XP. Spending points keeps your level and badges intact.
      </Title>
      <div className="panel pad stack">
        <div className="row">
          <Coins className="gold" size={32} />
          <h2>{available.toLocaleString()} points available</h2>
        </div>
        <details>
          <summary>How to earn points</summary>
          <p>
            Each quest challenge earns 10 points, plus 25 for completing the quest. Complete a
            domain for 100, defeat its optional boss for 150, answer a full exam for 250 or defeat
            the final boss for 500. Each achievement pays once.
          </p>
        </details>
        {s.rewards.map((r) => (
          <div className="row reward" key={r.id}>
            <Gift className="violet" />
            <div className="grow">
              <b>{r.name}</b>
              <p>{r.cost} points</p>
            </div>
            <button
              className="btn secondary"
              disabled={available < r.cost}
              onClick={() => {
                if (!confirm('Spend ' + r.cost + ' points on “' + r.name + '”?')) return
                update((d) => redeem(d, r.id))
                notice('Reward redeemed. Enjoy!')
              }}
            >
              Redeem
            </button>
            <button
              aria-label={'Delete ' + r.name}
              onClick={() => {
                if (confirm('Remove this reward from your list?'))
                  update((d) => {
                    d.rewards = d.rewards.filter((x) => x.id !== r.id)
                  })
              }}
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <form
          className="reward-form"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            update((d) => {
              d.rewards.push({ id: crypto.randomUUID(), name: name.trim(), cost: Number(cost) })
            })
            setName('')
            notice('Personal reward added')
          }}
        >
          <label>
            Personal reward
            <input
              className="input"
              placeholder="A walk in the park"
              maxLength={50}
              value={name}
              required
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Points
            <input
              className="input"
              type="number"
              min="1"
              max="100000"
              required
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </label>
          <button className="btn" disabled={!name.trim()}>
            <Plus />
            Add
          </button>
        </form>
      </div>
      <h2 className="subtitle">Achievement badges</h2>
      <div className="badges">
        {[...domains, { id: 7, name: 'Final boss' }].map((d) => {
          const unlocked = !!s.earned[d.id === 7 ? 'final' : 'domain' + d.id]
          return (
            <div className={'panel badge ' + (unlocked ? '' : 'locked')} key={d.id} title={d.name}>
              {d.id === 7 ? <Sigil n={4} icon={Trophy} /> : <Sigil n={d.id} />}
              <b>{d.id === 7 ? 'Mastery' : 'Domain ' + d.id}</b>
              <span>{unlocked ? 'Earned' : 'Locked'}</span>
            </div>
          )
        })}
      </div>
      {!!s.spent.length && (
        <>
          <h2 className="subtitle">Redemption history</h2>
          <div className="panel divided">
            {s.spent.map((r, i) => (
              <div className="line between" key={i}>
                <span>
                  {r.name} · {new Date(r.at).toLocaleDateString()}
                </span>
                <b>−{r.cost}</b>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
export function Library() {
  const [query, search] = useState('')
  const list = Object.values(sections).filter((t) =>
    (t.ref + ' ' + t.title + ' ' + t.lesson.map((l) => l.text).join(' '))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  )
  return (
    <div className="narrow">
      <Title title="Study library" kicker="Source materials">
        Open the original PDFs or jump to a specific quest. Page numbers refer to the PDF viewer.
      </Title>
      <div className="grid sm:grid-cols-2 gap-4">
        <a className="panel pad game" target="_blank" rel="noreferrer" href={pdf('book')}>
          <BookOpen className="mint" />
          <h3>Unofficial study guide</h3>
          <p>444 pages · PDF</p>
          <strong>
            Open book <ExternalLink />
          </strong>
        </a>
        <a className="panel pad game" target="_blank" rel="noreferrer" href={pdf('slides')}>
          <MonitorPlay className="violet" />
          <h3>Speed reading slides</h3>
          <p>362 pages · PDF</p>
          <strong>
            Open slides <ExternalLink />
          </strong>
        </a>
      </div>
      <h2 className="subtitle">Find a topic</h2>
      <input
        className="input mb-4"
        type="search"
        placeholder="Search by keyword or quest number"
        value={query}
        aria-label="Search lessons"
        onChange={(e) => search(e.target.value)}
      />
      <div className="panel divided">
        {list.length ? (
          list.map((t) => (
            <div key={t.ref} className="line row wraprow">
              <a className="grow link" href={'#quest/' + t.ref}>
                {t.ref} · {t.title}
              </a>
              <Source page={t.book} />
              <Source source="slides" page={t.slide} />
            </div>
          ))
        ) : (
          <p className="pad">No lessons matched. Try another keyword.</p>
        )}
      </div>
      <h2 className="subtitle">Credits and license</h2>
      <div className="panel pad stack">
        <p>
          Based on <em>Unofficial Study Guide: ISC2 AI Security Certification Pilot Exam</em> by
          Vijayamurugan P &amp; Claude, first edition, November 2026, and the accompanying speed
          reading slides. The study material has been reorganized and adapted into lessons, games
          and new questions under{' '}
          <a
            className="link"
            href="https://creativecommons.org/licenses/by-sa/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY-SA 4.0
          </a>
          .
        </p>
        <p>
          This independent study aid is unaffiliated with ISC2. ISC2 is a trademark of ISC2, Inc.
          The questions are for practice and do not predict an official exam result.
        </p>
      </div>
    </div>
  )
}
export function Settings() {
  const { s, replace, notice } = useStore()
  const [error, showError] = useState('')
  function backup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'ai-trainer-' + new Date().toISOString().slice(0, 10) + '.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="narrow">
      <Back />
      <Title title="Settings and backups" kicker="Local profile">
        Progress stays in this browser on this device. Export a copy before clearing site data or
        moving to a different browser.
      </Title>
      <div className="panel pad stack">
        <h2>Back up your progress</h2>
        <div className="row wraprow">
          <button className="btn" onClick={backup}>
            <Download />
            Export backup
          </button>
          <label className="btn secondary file">
            <Upload />
            Restore backup
            <input
              type="file"
              accept=".json,application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (!file) return
                showError('')
                try {
                  const next = parseBackup(await file.text())
                  if (
                    confirm(
                      'Replace your current progress with this backup (' +
                        next.completed.length +
                        ' completed quests)?',
                    )
                  ) {
                    replace(next)
                    notice('Backup restored')
                    go('')
                  }
                } catch (err) {
                  showError(err instanceof Error ? err.message : 'Could not open backup.')
                }
              }}
            />
          </label>
        </div>
        {error && (
          <p role="alert" className="red">
            {error}
          </p>
        )}
      </div>
      <div className="panel pad stack mt-6">
        <h3>Reset this profile</h3>
        <p>Remove all progress, rewards and challenge history from this browser.</p>
        <button
          className="btn secondary self-start red"
          onClick={() => {
            if (
              confirm('Permanently reset this profile? Only a backup can restore your progress.')
            ) {
              replace(fresh())
              notice('Profile reset')
              go('')
            }
          }}
        >
          <RotateCcw />
          Reset progress
        </button>
      </div>
    </div>
  )
}
