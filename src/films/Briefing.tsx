import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import {
  ArrowRight, AudioLines, Captions, Check, CircleCheck, CircleHelp, Clapperboard,
  Layers, ListVideo, Maximize, Minimize, Pause, Play, RotateCcw, SkipBack, SkipForward,
  Sparkles, Volume2, VolumeX,
} from 'lucide-react'
import type { Section } from '../catalog'
import { code, useStore } from '../ui'
import { Diagram } from './Diagram'
import { InteractiveLab } from './InteractiveLab'
import { MaterialDeck } from './MaterialDeck'
import { SlideVisual } from './SlideVisual'
import { scripts, materials, tracks, frameAt, stamp } from './story'
import './film.css'

type Props = { topic: Section; review: boolean; onNext: () => void }
type StageMode = 'story' | 'material' | 'diagram'
const speeds = [.75, 1, 1.25, 1.5, 2]

export default function Briefing({ topic, review, onNext }: Props) {
  const { s, update } = useStore()
  const ref = topic.ref
  const film = scripts[ref]
  const { scenes, check, labs = [] } = film
  const material = materials[ref]
  const { cues, hash } = tracks[ref]
  const total = cues[cues.length - 1]
  const saved = s.briefings?.[ref]
  const audio = useRef<HTMLAudioElement>(null)
  const player = useRef<HTMLDivElement>(null)

  const [playing, setPlaying] = useState(false)
  const [fallback, silent] = useState(false)
  const [muted, mute] = useState(false)
  const [subtitles, captions] = useState(true)
  const [expanded, expand] = useState(false)
  const [rate, speed] = useState(1)
  const [answer, choose] = useState(saved?.answer)
  const [checkpoint, ask] = useState(saved?.checkpoint ?? false)
  const [completedLabs, setCompletedLabs] = useState<number[]>(saved?.labs ?? [])
  const [activeLab, setActiveLab] = useState<number | null>(null)
  const [time, display] = useState(Math.min(saved?.time ?? 0, total))
  const [stageOverride, setStageOverride] = useState<StageMode | null>(null)
  const [manualSlidePage, setManualSlidePage] = useState<number | null>(null)
  const [pinnedItem, setPinnedItem] = useState<number | null>(null)
  const [checkedExam, setCheckedExam] = useState<number[]>([])
  const [showSummary, setShowSummary] = useState(false)

  const position = useRef(time)
  const lastSave = useRef(time)
  const ended = time >= total
  const { scene, beat, phase } = frameAt(cues, time)
  const current = scenes[scene]
  const [reduce] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const memory = useRef({ time, answer, checkpoint, labs: completedLabs, finished: saved?.finished ?? false })
  const persist = useRef(update)
  persist.current = update

  const sceneSlides = material.slides.filter((sl) => (sl.scenes ? sl.scenes.includes(scene) : sl.scene === scene))
  const defaultMode: StageMode = sceneSlides.length > 0 ? 'material' : (scene === 0 && !labs.length ? 'story' : 'diagram')
  const stageMode: StageMode =
    stageOverride === 'story' && (scene !== 0 || labs.length > 0)
      ? (sceneSlides.length ? 'material' : 'diagram')
      : stageOverride === 'material' && sceneSlides.length === 0
        ? (scene === 0 && !labs.length ? 'story' : 'diagram')
        : (stageOverride ?? defaultMode)

  const autoSlideIdx = sceneSlides.length
    ? Math.min(sceneSlides.length - 1, Math.floor((phase / 3) * sceneSlides.length))
    : 0
  const activeSlide =
    sceneSlides.find((sl) => sl.page === manualSlidePage) ?? sceneSlides[autoSlideIdx] ?? null

  useEffect(() => {
    setStageOverride(null)
    setManualSlidePage(null)
    setPinnedItem(null)
  }, [scene])

  useEffect(() => {
    setPinnedItem(null)
  }, [activeSlide?.page])

  function savePosition() {
    const next = { ...memory.current, time: Math.round(position.current * 1000) / 1000 }
    if (next.time === lastSave.current && !next.checkpoint && !next.finished && next.time === 0) return
    lastSave.current = next.time
    persist.current((data) => { data.briefings ??= {}; data.briefings[ref] = next })
  }
  function move(to: number) {
    const t = Math.max(0, Math.min(total, to))
    position.current = t
    display(t)
  }
  function stop() {
    audio.current?.pause()
    setPlaying(false)
    savePosition()
  }
  function play() {
    if (checkpoint || activeLab !== null) return
    setShowSummary(false)
    if (position.current >= total) jump(0)
    setPlaying(true)
    const media = audio.current!
    if (!fallback) {
      media.playbackRate = rate
      media.play().catch((e) => {
        if (e.name !== 'AbortError') { silent(true); captions(true) }
      })
    }
  }
  function jump(to: number, focusPlayer = false) {
    setShowSummary(false)
    setActiveLab(null)
    move(to)
    ask(false)
    memory.current.checkpoint = false
    if (!fallback && audio.current?.readyState) audio.current.currentTime = position.current
    if (to >= total) stop()
    else savePosition()
    if (focusPlayer) {
      player.current?.scrollIntoView({ block: 'center' })
      player.current?.focus({ preventScroll: true })
    }
  }
  function showLab(idx: number) {
    const boundary = cues[Math.min(cues.length - 1, (labs[idx].afterScene + 1) * 3)]
    setShowSummary(false)
    setActiveLab(idx)
    ask(false)
    memory.current.checkpoint = false
    move(boundary)
    if (!fallback && audio.current?.readyState) audio.current.currentTime = boundary
    stop()
  }
  function completeLab(idx: number) {
    const next = completedLabs.includes(idx) ? completedLabs : [...completedLabs, idx]
    memory.current.labs = next
    setCompletedLabs(next)
    savePosition()
  }
  function resumeAfterLab(idx: number) {
    const boundary = cues[Math.min(cues.length - 1, (labs[idx].afterScene + 1) * 3)]
    jump(boundary)
    setPlaying(true)
    if (!fallback) audio.current!.play().catch((e) => { if (e.name !== 'AbortError') { silent(true); captions(true) } })
  }
  function showCheck() {
    setShowSummary(false)
    setActiveLab(null)
    move(cues[9])
    if (!fallback && audio.current?.readyState) audio.current.currentTime = cues[9]
    memory.current.checkpoint = true
    ask(true)
    stop()
  }
  function resume() {
    jump(cues[9])
    setPlaying(true)
    if (!fallback) audio.current!.play().catch((e) => { if (e.name !== 'AbortError') { silent(true); captions(true) } })
  }
  function finish() {
    memory.current.finished = true
    move(total)
    stop()
    setShowSummary(true)
  }

  function selectSlideInPlayer(targetScene: number, slidePage: number) {
    jump(cues[targetScene * 3], true)
    setStageOverride('material')
    setManualSlidePage(slidePage)
    setPinnedItem(null)
  }

  function toggleExam(idx: number) {
    setCheckedExam((prev) => prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx])
  }

  useEffect(() => {
    const media = audio.current!
    const leave = () => { if (document.hidden) { media.pause(); setPlaying(false); savePosition() } }
    const sync = () => expand(document.fullscreenElement === player.current)
    document.addEventListener('visibilitychange', leave)
    document.addEventListener('fullscreenchange', sync)
    return () => {
      media.pause()
      document.removeEventListener('visibilitychange', leave)
      document.removeEventListener('fullscreenchange', sync)
      savePosition()
    }
  }, [])

  useEffect(() => {
    if (!playing) return
    let frame: number, last = performance.now()
    const tick = (now: number) => {
      if (now - last >= 32) {
        const next = fallback ? position.current + (now - last) * rate / 1000 : audio.current!.currentTime
        last = now
        if (position.current < cues[9] && next >= cues[9] && answer === undefined) { showCheck(); return }
        const labIdx = labs.findIndex((lab, idx) => {
          const boundary = cues[Math.min(cues.length - 1, (lab.afterScene + 1) * 3)]
          return !completedLabs.includes(idx) && position.current < boundary && next >= boundary
        })
        if (labIdx !== -1) { showLab(labIdx); return }
        if (next >= total) { finish(); return }
        move(next)
        if (Math.abs(next - lastSave.current) >= 5) savePosition()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, rate, fallback, answer, completedLabs])

  function fullscreen() {
    if (document.fullscreenElement) { void document.exitFullscreen(); return }
    if (expanded) { expand(false); return }
    if (player.current?.requestFullscreen) player.current.requestFullscreen().catch(() => expand(true))
    else expand(true)
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape' && expanded) { expand(false); return }
    if (checkpoint || activeLab !== null || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); jump(time + (e.key === 'ArrowRight' ? 10 : -10)) }
    if (e.key.toLowerCase() === 'k' || (e.key === ' ' && e.target === e.currentTarget)) {
      e.preventDefault()
      if (playing) stop(); else play()
    }
  }

  const playLabel = playing ? 'Pause briefing' : ended ? 'Replay briefing' : time ? 'Resume briefing' : 'Play briefing'
  const PlayIcon = playing ? Pause : ended ? RotateCcw : Play
  const secondaryLabel = scene === 0 && !labs.length ? 'Story' : 'Diagram'
  const secondaryMode: StageMode = scene === 0 && !labs.length ? 'story' : 'diagram'

  return <>
    <div className="cinema">
      <div className={'screen panel' + (expanded ? ' theater' : '')} ref={player} tabIndex={0} aria-label="Animated lesson player" role="region" onKeyDown={key}>
        <audio preload="metadata" ref={audio} muted={muted} src={import.meta.env.BASE_URL + 'narration/' + ref + '.mp3?v=' + hash.slice(0, 12)}
          onLoadedMetadata={(e) => { e.currentTarget.currentTime = position.current; e.currentTarget.playbackRate = rate }}
          onEnded={finish} onError={() => { silent(true); captions(true) }} />

        {activeLab !== null && labs[activeLab] ? (
          <InteractiveLab
            lab={labs[activeLab]}
            done={completedLabs.includes(activeLab)}
            expanded={expanded}
            onComplete={() => completeLab(activeLab)}
            onContinue={() => resumeAfterLab(activeLab)}
            onExitFullscreen={fullscreen}
          />
        ) : checkpoint ? <div className="pause-card">
          <div className="kicker row"><CircleHelp size={18} /> Pause &amp; predict · Ungraded</div>
          <h2>{check.prompt}</h2>
          {check.options.map((label, i) => <button key={label} disabled={answer !== undefined}
            className={'option ' + (answer === undefined ? '' : i === check.answer ? 'right' : i === answer ? 'wrong' : '')}
            onClick={() => { choose(i); memory.current.answer = i; savePosition() }}>
            <span>{answer !== undefined && i === check.answer ? <Check size={17} /> : String.fromCharCode(65 + i)}</span>{label}
          </button>)}
          {answer !== undefined && <p role="status"><b className={answer === check.answer ? 'mint' : 'gold'}>{answer === check.answer ? 'Correct. ' : 'Take another look. '}</b>{check.why}</p>}
          <div className="between wraprow">
            <button className="link" onClick={() => jump(cues[6])}><RotateCcw size={16} /> Review scene 3</button>
            <button className={answer !== undefined ? 'btn' : 'link'} onClick={resume}>{answer === undefined ? 'Skip question' : 'Continue briefing'} <ArrowRight size={16} /></button>
          </div>
          {expanded && <button aria-label="Exit full screen" onClick={fullscreen} className="exit-film"><Minimize /></button>}
        </div> : showSummary ? <div className="pause-card summary-card">
          <div className="kicker row"><CircleCheck size={18} /> Briefing complete · Exam readiness</div>
          <h2>Remember for the exam</h2>
          <div className="exam-checklist compact">
            {material.examPoints.map((pt, i) => {
              const checked = checkedExam.includes(i)
              return (
                <button
                  key={i}
                  type="button"
                  aria-pressed={checked}
                  className={'exam-check-item' + (checked ? ' checked' : '')}
                  onClick={() => toggleExam(i)}
                >
                  <span className="exam-box" aria-hidden="true">{checked && <Check size={14} />}</span>
                  <span>{pt}</span>
                </button>
              )
            })}
          </div>
          <div className="between wraprow">
            <button type="button" className="btn secondary" onClick={() => { jump(0); play() }}>
              <RotateCcw size={16} /> Replay briefing
            </button>
            <button type="button" className="btn" onClick={onNext}>
              {review ? 'Return' : 'Make a decision'} <ArrowRight size={16} />
            </button>
          </div>
          {expanded && <button aria-label="Exit full screen" onClick={fullscreen} className="exit-film"><Minimize /></button>}
        </div> : <>
          <div className="stage">
            <div className="stage-bar">
              <div className="scene-head">
                <div className="kicker row"><Clapperboard size={15} />Scene {code(scene + 1)} / 05</div>
                <h2>{current.title}</h2>
              </div>
              {sceneSlides.length > 0 && (
                <div className="stage-toggle" role="group" aria-label="Stage view">
                  <button
                    type="button"
                    aria-pressed={stageMode === 'material'}
                    onClick={() => setStageOverride('material')}
                  >
                    <Layers size={14} /> Material
                  </button>
                  <button
                    type="button"
                    aria-pressed={stageMode === secondaryMode}
                    onClick={() => setStageOverride(secondaryMode)}
                  >
                    <Sparkles size={14} /> {secondaryLabel}
                  </button>
                </div>
              )}
            </div>

            {stageMode === 'material' && activeSlide ? (
              <div className="artboard artboard-material">
                {sceneSlides.length > 1 && (
                  <div className="slide-pills" role="group" aria-label="Scene slides">
                    {sceneSlides.map((sl, idx) => (
                      <button
                        key={sl.page}
                        type="button"
                        aria-pressed={activeSlide.page === sl.page}
                        onClick={() => setManualSlidePage(sl.page)}
                      >
                        <span className="mono">{code(idx + 1)}</span> {sl.title}
                      </button>
                    ))}
                  </div>
                )}
                <SlideVisual
                  slide={activeSlide}
                  t={reduce ? Math.floor(phase) + .45 : phase}
                  reduce={reduce}
                  pinned={pinnedItem}
                  onPin={setPinnedItem}
                />
              </div>
            ) : (
              <div
                className="artboard artboard-diagram"
                onClick={() => playing ? stop() : play()}
              >
                <Diagram
                  refId={ref}
                  first={scene === 0 && stageMode === 'story'}
                  s={current}
                  t={reduce ? Math.floor(phase) + .45 : phase}
                  onPick={scene === 0 && stageMode === 'story' ? undefined : (k) => jump(cues[3 * scene + k])}
                />
              </div>
            )}

            <div className="film-steps">
              {current.beats.map(([label], k) => <button key={k} aria-current={beat % 3 === k ? 'step' : undefined}
                title={'Jump to ' + label} onClick={() => jump(cues[3 * scene + k])}><span>{code(k + 1)}</span>{label}</button>)}
            </div>
          </div>
          <div className={'film-caption' + (!subtitles ? ' cc-off' : '')}>
            {subtitles && <div>{current.beats[beat % 3][2]}</div>}
          </div>
          <div className="controls">
            <div className="seek">
              <div className="elapsed" style={{ width: 100 * time / total + '%' }} />
              {[3, 6, 9, 12].map((i) => <span key={i} style={{ left: 100 * cues[i] / total + '%' }} />)}
              <input type="range" min="0" max={total} step=".1" value={time}
                aria-label="Seek briefing" aria-valuetext={stamp(time) + ' of ' + stamp(total)} onChange={(e) => jump(Number(e.target.value))} />
            </div>
            <div className="control-row">
              <button className="play-button" title={playLabel + ' (K)'} aria-label={playLabel} onClick={() => playing ? stop() : play()}>
                <PlayIcon fill={ended ? 'none' : 'currentColor'} /><span>{playing ? 'Pause' : ended ? 'Replay' : time ? 'Resume' : 'Play'}</span>
              </button>
              <button aria-label="Previous scene" title="Previous scene" disabled={!scene && !time} onClick={() => jump(cues[Math.max(0, scene - 1) * 3])}><SkipBack /></button>
              <button aria-label="Next scene" title="Next scene" disabled={scene === 4} onClick={() => jump(cues[(scene + 1) * 3])}><SkipForward /></button>
              <span className="film-time">{stamp(time)} <span>/ {stamp(total)}</span></span>
              <select value={rate} title="Playback speed" aria-label="Playback speed" onChange={(e) => { const r = Number(e.target.value); speed(r); audio.current!.playbackRate = r }}>
                {speeds.map((r) => <option key={r} value={r}>{r}×</option>)}
              </select>
              <button title="Captions" aria-label="Captions" disabled={fallback} aria-pressed={subtitles} onClick={() => captions(!subtitles)}><Captions /></button>
              <button title="Narration" aria-label={muted ? 'Unmute narration' : 'Mute narration'} disabled={fallback} onClick={() => mute(!muted)}>{muted || fallback ? <VolumeX /> : <Volume2 />}</button>
              <button title="Full screen" aria-label={expanded ? 'Exit full screen' : 'Full screen'} onClick={fullscreen}>{expanded ? <Minimize /> : <Maximize />}</button>
            </div>
            {fallback && <div className="audio-note" role="status">Audio unavailable. The animation will continue with captions.</div>}
          </div>
        </>}
      </div>
      <aside className="panel scene-list">
        <h3 className="row"><ListVideo />Lesson scenes</h3>
        {scenes.map((c, i) => <div key={c.title}>
          <button className="chapter-link" aria-current={!checkpoint && !showSummary && activeLab === null && scene === i ? 'step' : undefined} onClick={() => jump(cues[3 * i])}>
            <span>{!checkpoint && !showSummary && activeLab === null && scene === i && playing ? <AudioLines size={16} /> : code(i + 1)}</span>
            {c.title}<small>{stamp(cues[3 * i])}</small>
          </button>
          {labs.map((lab, lIdx) => lab.afterScene === i && (
            <button key={lab.title} className="interlude" aria-current={activeLab === lIdx ? 'step' : undefined} onClick={() => showLab(lIdx)}>
              <Layers size={15} />{lab.title}{completedLabs.includes(lIdx) && <Check size={15} />}
            </button>
          ))}
          {i === 2 && <button className="interlude" aria-current={checkpoint ? 'step' : undefined} onClick={showCheck}><CircleHelp size={15} />Pause &amp; predict{answer !== undefined && <Check size={15} />}</button>}
        </div>)}
        <div className="next-action"><button className="btn" onClick={onNext}>{review ? 'Return' : 'Make a decision'}<ArrowRight /></button></div>
      </aside>
    </div>

    <div className="scenario-note"><div className="kicker">Scenario brief</div><p>{topic.brief}</p></div>

    <MaterialDeck
      topic={topic}
      film={film}
      material={material}
      cues={cues}
      currentScene={scene}
      currentBeat={beat}
      currentSlidePage={stageMode === 'material' ? activeSlide?.page : undefined}
      checkedExam={checkedExam}
      onToggleExam={toggleExam}
      onJump={jump}
      onSelectSlideInPlayer={selectSlideInPlayer}
    />
  </>
}
