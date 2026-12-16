import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Layers,
  ListChecks,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { bossBank, cards, chapter, type Section } from '../catalog'
import { Options, Source, code } from '../ui'
import { SlideVisual } from './SlideVisual'
import { loadAiscDomain, stamp, type AiscTopic, type Film, type SectionMaterial } from './story'

type TabId = 'slides' | 'guide' | 'book' | 'exam' | 'transcript'

type MaterialDeckProps = {
  topic: Section
  film: Film
  material: SectionMaterial
  cues: number[]
  currentScene: number
  currentBeat: number
  currentSlidePage?: number
  checkedExam: number[]
  onToggleExam: (idx: number) => void
  onJump: (time: number, focusPlayer?: boolean) => void
  onSelectSlideInPlayer: (scene: number, slidePage: number) => void
}

export function MaterialDeck({
  topic,
  film,
  material,
  cues,
  currentBeat,
  currentSlidePage,
  checkedExam,
  onToggleExam,
  onJump,
  onSelectSlideInPlayer,
}: MaterialDeckProps) {
  const [tab, setTab] = useState<TabId>('slides')
  const [slideIdx, setSlideIdx] = useState(0)
  const [pinnedItem, setPinnedItem] = useState<number | null>(null)
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [aiscTopics, setAiscTopics] = useState<AiscTopic[] | null>(null)
  const [guideIdx, setGuideIdx] = useState(0)
  const [practiceIdx, setPracticeIdx] = useState(0)
  const [practicePick, setPracticePick] = useState<Record<string, number>>({})

  useEffect(() => {
    let live = true
    setGuideIdx(0)
    setPracticeIdx(0)
    loadAiscDomain(chapter(topic.ref)).then((dom) => {
      if (live) setAiscTopics(dom[topic.ref] ?? [])
    })
    return () => {
      live = false
    }
  }, [topic.ref])

  const sectionCards = useMemo(
    () => cards.filter((c) => c.refs.includes(topic.ref)),
    [topic.ref],
  )
  const guideQuestions = useMemo(
    () => bossBank.filter((q) => q.source === 'aisc' && q.ref === topic.ref).slice(0, 3),
    [topic.ref],
  )

  const safeSlideIdx = Math.min(slideIdx, Math.max(0, material.slides.length - 1))
  const activeSlide = material.slides[safeSlideIdx]
  const safeGuideIdx = Math.min(guideIdx, Math.max(0, (aiscTopics?.length ?? 1) - 1))
  const activeGuide = aiscTopics?.[safeGuideIdx] ?? null
  const activePractice = guideQuestions[Math.min(practiceIdx, Math.max(0, guideQuestions.length - 1))]
  const pickedPractice = activePractice ? practicePick[activePractice.id] : undefined
  const allRevealed = sectionCards.length > 0 && sectionCards.every((c) => revealed[c.id])

  function selectSlide(idx: number) {
    setSlideIdx(idx)
    setPinnedItem(null)
  }

  function toggleAllTerms() {
    const next = !allRevealed
    const map: Record<string, boolean> = {}
    for (const c of sectionCards) map[c.id] = next
    setRevealed(map)
  }

  const tabs: { id: TabId; label: string; count?: number; icon: typeof Layers }[] = [
    { id: 'slides', label: 'Slides', count: material.slides.length, icon: Layers },
    { id: 'guide', label: 'Topic guide', count: aiscTopics?.length, icon: Compass },
    { id: 'book', label: 'Book deep dive', count: material.book.length, icon: BookOpen },
    {
      id: 'exam',
      label: 'Exam points & terms',
      count: material.examPoints.length + sectionCards.length,
      icon: ListChecks,
    },
    { id: 'transcript', label: 'Transcript', icon: FileText },
  ]

  return (
    <section className="panel material-deck" aria-label="In-depth lesson material">
      <div className="deck-tabs" role="tablist" aria-label="Study material views">
        {tabs.map(({ id, label, count, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`deck-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`deck-panel-${id}`}
            className={'deck-tab' + (tab === id ? ' on' : '')}
            onClick={() => setTab(id)}
          >
            <Icon size={16} aria-hidden="true" />
            <span>{label}</span>
            {count !== undefined && <small>{count}</small>}
          </button>
        ))}
      </div>

      {tab === 'slides' && activeSlide && (
        <div role="tabpanel" id="deck-panel-slides" aria-labelledby="deck-tab-slides" className="deck-body">
          <div className="slide-strip" aria-label="Section slides">
            {material.slides.map((sl, i) => (
              <button
                key={sl.page}
                type="button"
                className={'slide-pill' + (safeSlideIdx === i ? ' on' : '')}
                onClick={() => selectSlide(i)}
              >
                <span className="mono">{code(i + 1)}</span>
                <span className="slide-pill-title">{sl.title}</span>
                {currentSlidePage === sl.page && (
                  <span className="live-dot" title="Active in player" aria-label="Active in player" />
                )}
              </button>
            ))}
          </div>

          <SlideVisual
            slide={activeSlide}
            t={2.5}
            interactive
            pinned={pinnedItem}
            onPin={setPinnedItem}
          />

          <div className="deck-foot between wraprow">
            <div className="row wraprow">
              <button
                type="button"
                className="btn secondary"
                onClick={() => onSelectSlideInPlayer(activeSlide.scene, activeSlide.page)}
              >
                <Play size={15} />
                Play this topic in briefing
              </button>
              <Source source="slides" page={activeSlide.page} />
            </div>
            <div className="row">
              <button
                type="button"
                className="deck-nav-btn"
                disabled={safeSlideIdx === 0}
                onClick={() => selectSlide(safeSlideIdx - 1)}
              >
                <ChevronLeft size={16} />
                Previous
              </button>
              <span className="mono quiet">
                {safeSlideIdx + 1} / {material.slides.length}
              </span>
              <button
                type="button"
                className="deck-nav-btn"
                disabled={safeSlideIdx === material.slides.length - 1}
                onClick={() => selectSlide(safeSlideIdx + 1)}
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'guide' && (
        <div role="tabpanel" id="deck-panel-guide" aria-labelledby="deck-tab-guide" className="deck-body aisc-guide">
          {!aiscTopics ? (
            <p className="quiet">Loading topic guide…</p>
          ) : activeGuide && (
            <>
              <div className="slide-strip" aria-label="Sub-objectives">
                {aiscTopics.map((t, i) => (
                  <button
                    key={t.code}
                    type="button"
                    className={'slide-pill' + (safeGuideIdx === i ? ' on' : '')}
                    onClick={() => setGuideIdx(i)}
                  >
                    <span className="mono">{code(i + 1)}</span>
                    <span className="slide-pill-title">{t.title}</span>
                    {t.foundation && <span className="aisc-tag">Foundation</span>}
                  </button>
                ))}
              </div>

              <div className="aisc-card">
                <div className="between wraprow">
                  <h3>{activeGuide.title}</h3>
                  <span className="sv-badge">
                    {activeGuide.foundation ? 'Domain foundation' : 'Objective ' + activeGuide.code}
                  </span>
                </div>
                <p className="aisc-overview">{activeGuide.overview}</p>

                <div className="aisc-callouts">
                  <div className="aisc-tip">
                    <div className="kicker row"><Sparkles size={14} /> Exam tip</div>
                    <p>{activeGuide.examTip}</p>
                  </div>
                  <div className="aisc-role">
                    <div className="kicker row"><ShieldAlert size={14} /> ISC2 AISC role relevance</div>
                    <p>{activeGuide.roleRelevance}</p>
                  </div>
                </div>

                {activeGuide.figure && (
                  <figure className="aisc-figure">
                    <div
                      className="aisc-svg"
                      dangerouslySetInnerHTML={{ __html: activeGuide.figure.svg }}
                    />
                    <figcaption>{activeGuide.figure.caption}</figcaption>
                  </figure>
                )}

                <div className="aisc-deep">
                  <h4>{activeGuide.deepDiveTitle}</h4>
                  {activeGuide.deepDive.map((p, pi) => (
                    <p key={pi}>{p}</p>
                  ))}
                </div>

                <details className="aisc-example">
                  <summary>{activeGuide.exampleTitle}</summary>
                  <div>
                    {activeGuide.example.map((p, pi) => (
                      <p key={pi}>{p}</p>
                    ))}
                  </div>
                </details>
              </div>

              {activePractice && (
                <div className="aisc-practice">
                  <div className="between wraprow">
                    <div>
                      <div className="kicker">Topic check · Ungraded</div>
                      <h4>Practice question {practiceIdx + 1} of {guideQuestions.length}</h4>
                    </div>
                    <div className="row">
                      {activePractice.difficulty && (
                        <span className="diff-badge">{activePractice.difficulty}</span>
                      )}
                      {guideQuestions.map((gq, gi) => (
                        <button
                          key={gq.id}
                          type="button"
                          className={'deck-nav-btn' + (practiceIdx === gi ? ' on' : '')}
                          onClick={() => setPracticeIdx(gi)}
                        >
                          {gi + 1}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="aisc-q-prompt">{activePractice.prompt}</p>
                  <Options
                    q={activePractice}
                    value={pickedPractice}
                    reveal={pickedPractice !== undefined}
                    onPick={
                      pickedPractice !== undefined
                        ? undefined
                        : (v) => setPracticePick((prev) => ({ ...prev, [activePractice.id]: v }))
                    }
                  />
                  {pickedPractice !== undefined && (
                    <div
                      role="status"
                      className={'callout ' + (pickedPractice === activePractice.answer ? '' : 'caution')}
                    >
                      <b>
                        {pickedPractice === activePractice.answer ? 'Correct.' : 'Not quite.'}
                      </b>
                      <p>{activePractice.reason}</p>
                      {activePractice.wrongReasons?.some(Boolean) && (
                        <div className="wrong-reasons">
                          <b>Why other options fail</b>
                          <ul>
                            {activePractice.wrongReasons.map((wr, oi) =>
                              wr ? (
                                <li
                                  key={oi}
                                  className={pickedPractice === oi ? 'picked-wrong' : undefined}
                                >
                                  <span className="mono">{String.fromCharCode(65 + oi)}.</span> {wr}
                                </li>
                              ) : null,
                            )}
                          </ul>
                        </div>
                      )}
                      <div className="mt-2">
                        <Source
                          source={activePractice.source}
                          page={activePractice.page}
                          reference={activePractice.reference}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'book' && (
        <div role="tabpanel" id="deck-panel-book" aria-labelledby="deck-tab-book" className="deck-body book-deep">
          <div className="book-toc" aria-label="Book subsections">
            {material.book.map((sub, i) => (
              <button
                key={sub.heading + i}
                type="button"
                className="book-jump"
                onClick={() =>
                  document.getElementById(`book-sub-${topic.ref}-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
              >
                {sub.heading}
              </button>
            ))}
          </div>

          {material.book.map((sub, i) => (
            <article key={sub.heading + i} id={`book-sub-${topic.ref}-${i}`} className="book-sub">
              <div className="between wraprow book-sub-head">
                <h3>{sub.heading}</h3>
                <Source page={sub.page} />
              </div>
              {sub.blocks.map((blk, bi) => {
                if (blk.kind === 'p') {
                  return (
                    <p
                      key={bi}
                      className={blk.callout ? `book-callout callout-${blk.callout}` : undefined}
                    >
                      {blk.callout === 'security' && <ShieldAlert size={16} aria-hidden="true" />}
                      {blk.callout === 'trap' && <AlertTriangle size={16} aria-hidden="true" />}
                      <span>{blk.text}</span>
                    </p>
                  )
                }
                if (blk.kind === 'list') {
                  return (
                    <ul key={bi} className="book-list">
                      {blk.items.map((item, li) => (
                        <li key={li}>{item}</li>
                      ))}
                    </ul>
                  )
                }
                if (blk.kind === 'figure') {
                  return (
                    <div key={bi} className="book-figure">
                      <div className="book-caption">{blk.caption}</div>
                      <ol>
                        {blk.steps.map((step, si) => (
                          <li key={si}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )
                }
                return (
                  <div key={bi} className="book-table-block">
                    <div className="book-caption">{blk.caption}</div>
                    <div className="sv-table-wrap">
                      <table className="sv-table book-table">
                        <thead>
                          <tr>
                            {blk.headers.map((h, hi) => (
                              <th key={hi} scope="col">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {blk.rows.map((row, ri) => (
                            <tr key={ri}>
                              {row.map((cell, ci) => (
                                <td key={ci} className={ci === 0 ? 'sv-first-col' : undefined}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              })}
            </article>
          ))}
        </div>
      )}

      {tab === 'exam' && (
        <div role="tabpanel" id="deck-panel-exam" aria-labelledby="deck-tab-exam" className="deck-body exam-tab">
          <div className="between wraprow">
            <div>
              <h3>Remember for the exam</h3>
              <p className="quiet">Check off each point once you can explain why it matters on the exam.</p>
            </div>
            <span className="mono tinted">
              {checkedExam.length} / {material.examPoints.length} checked
            </span>
          </div>

          <div className="exam-checklist">
            {material.examPoints.map((pt, i) => {
              const checked = checkedExam.includes(i)
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={checked}
                  className={'exam-check-item' + (checked ? ' checked' : '')}
                  onClick={() => onToggleExam(i)}
                >
                  <span className="exam-box" aria-hidden="true">
                    {checked && <Check size={14} />}
                  </span>
                  <span>{pt}</span>
                </button>
              )
            })}
          </div>

          <div className="callout caution">
            <b>Exam trap</b>
            <p>{topic.trap}</p>
          </div>

          {sectionCards.length > 0 && (
            <div className="terms-section">
              <div className="between wraprow">
                <h3>Key terms ({sectionCards.length})</h3>
                <div className="row">
                  <button type="button" className="link" onClick={toggleAllTerms}>
                    {allRevealed ? 'Collapse all' : 'Expand all'}
                  </button>
                  <a className="link" href={'#flash/' + topic.ref}>
                    Practice flashcards
                  </a>
                </div>
              </div>
              <div className="term-grid">
                {sectionCards.map((c) => {
                  const open = !!revealed[c.id]
                  return (
                    <button
                      key={c.id}
                      type="button"
                      aria-expanded={open}
                      className={'term-card' + (open ? ' open' : '')}
                      onClick={() => setRevealed((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
                    >
                      <div className="between">
                        <strong>{c.term}</strong>
                        <span className="mono quiet">{open ? '−' : '+'}</span>
                      </div>
                      <p>{open ? c.definition : 'Click to reveal definition'}</p>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'transcript' && (
        <div role="tabpanel" id="deck-panel-transcript" aria-labelledby="deck-tab-transcript" className="deck-body transcript-body">
          {film.scenes.map((c, i) => (
            <section key={c.title} className="transcript-scene">
              <div className="between wraprow">
                <h3>
                  <span className="mono tinted">{code(i + 1)}</span> {c.title}
                </h3>
                <div className="row">
                  <Source page={c.book} />
                  <Source source="slides" page={c.slide} />
                </div>
              </div>
              {c.beats.map(([label, , voice], j) => {
                const idx = 3 * i + j
                const isLive = currentBeat === idx
                return (
                  <button
                    key={j}
                    type="button"
                    className={'transcript-cue' + (isLive ? ' active' : '')}
                    onClick={() => onJump(cues[idx], true)}
                  >
                    <span className="mono">{stamp(cues[idx])}</span>
                    <span>
                      <b>{label}. </b>
                      {voice}
                    </span>
                  </button>
                )
              })}
            </section>
          ))}
        </div>
      )}
    </section>
  )
}
