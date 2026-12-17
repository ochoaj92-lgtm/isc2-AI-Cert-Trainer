import { useEffect, useMemo, useState, type DragEvent } from 'react'
import { ArrowRight, Check, GripVertical, Layers, Minimize, RotateCcw, Sparkles } from 'lucide-react'
import type { DragLab } from './story'

type Props = {
  lab: DragLab
  done: boolean
  expanded: boolean
  onComplete: () => void
  onContinue: () => void
  onExitFullscreen: () => void
}

function derangedOrder(items: string[]): number[] {
  const n = items.length
  if (n <= 1) return [0]
  // Deterministic non-trivial permutation so items never start already solved in order
  const seed = items.reduce((acc, s) => acc + s.length, 0)
  const arr = items.map((_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = (seed + i * 3) % (i + 1)
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  if (arr.every((v, i) => v === i)) {
    arr.push(arr.shift()!)
  }
  return arr
}

export function InteractiveLab({ lab, done, expanded, onComplete, onContinue, onExitFullscreen }: Props) {
  const items = useMemo(
    () => (lab.kind === 'match' ? lab.pairs.map((p) => p.item) : lab.steps),
    [lab],
  )
  const targets = useMemo(
    () => (lab.kind === 'match' ? lab.pairs.map((p) => p.target) : lab.steps.map((_, i) => `Step ${i + 1}`)),
    [lab],
  )
  const bankOrder = useMemo(() => derangedOrder(items), [items])

  const [slots, setSlots] = useState<(number | null)[]>(() =>
    done ? items.map((_, i) => i) : items.map(() => null),
  )
  const [selected, setSelected] = useState<number | null>(null)
  const [dragging, setDragging] = useState<number | null>(null)
  const [overSlot, setOverSlot] = useState<number | null>(null)
  const [checked, setChecked] = useState(done)
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    setSlots(done ? items.map((_, i) => i) : items.map(() => null))
    setSelected(null)
    setDragging(null)
    setOverSlot(null)
    setChecked(done)
    setAttempts(0)
  }, [lab, items, done])

  const placedSet = new Set(slots.filter((v): v is number => v !== null))
  const unplaced = bankOrder.filter((idx) => !placedSet.has(idx))
  const allFilled = slots.every((v) => v !== null)
  const allCorrect = slots.every((v, i) => v === i)

  function placeItem(itemIdx: number, slotIdx: number) {
    setSlots((prev) => {
      const next = [...prev]
      const oldSlot = next.indexOf(itemIdx)
      const displaced = next[slotIdx]
      if (oldSlot !== -1) next[oldSlot] = displaced
      next[slotIdx] = itemIdx
      return next
    })
    setSelected(null)
    setDragging(null)
    setOverSlot(null)
    setChecked(false)
  }

  function removeFromSlot(slotIdx: number) {
    if (slots[slotIdx] === null) return
    setSlots((prev) => {
      const next = [...prev]
      next[slotIdx] = null
      return next
    })
    setSelected(null)
    setChecked(false)
  }

  function checkAnswers() {
    setChecked(true)
    if (allCorrect) {
      onComplete()
    } else {
      setAttempts((n) => n + 1)
    }
  }

  function showSolution() {
    setSlots(items.map((_, i) => i))
    setSelected(null)
    setChecked(true)
    onComplete()
  }

  function resetLab() {
    setSlots(items.map(() => null))
    setSelected(null)
    setDragging(null)
    setOverSlot(null)
    setChecked(false)
  }

  function onDragStart(e: DragEvent<HTMLElement>, itemIdx: number) {
    e.dataTransfer.setData('text/plain', String(itemIdx))
    e.dataTransfer.effectAllowed = 'move'
    setDragging(itemIdx)
    setSelected(itemIdx)
  }

  function onDropSlot(e: DragEvent<HTMLElement>, slotIdx: number) {
    e.preventDefault()
    const raw = e.dataTransfer.getData('text/plain')
    const itemIdx = raw !== '' ? Number(raw) : (dragging ?? selected)
    if (itemIdx !== null && !Number.isNaN(itemIdx) && itemIdx >= 0 && itemIdx < items.length) {
      placeItem(itemIdx, slotIdx)
    }
    setOverSlot(null)
    setDragging(null)
  }

  function onDropBank(e: DragEvent<HTMLElement>) {
    e.preventDefault()
    const raw = e.dataTransfer.getData('text/plain')
    const itemIdx = raw !== '' ? Number(raw) : (dragging ?? selected)
    if (itemIdx !== null && !Number.isNaN(itemIdx)) {
      const slotIdx = slots.indexOf(itemIdx)
      if (slotIdx !== -1) removeFromSlot(slotIdx)
    }
    setOverSlot(null)
    setDragging(null)
  }

  return (
    <div className="pause-card lab-card" role="region" aria-label={`Interactive lab: ${lab.title}`}>
      <div className="kicker row">
        <Layers size={17} /> Interactive lab · {lab.kind === 'match' ? 'Drag to match' : 'Drag to sequence'}
      </div>
      <h2>{lab.title}</h2>
      <p className="lab-prompt">
        {lab.prompt} <span className="lab-hint">(Drag cards or click a card then click a slot.)</span>
      </p>

      <div className="lab-grid">
        <div
          className="lab-bank"
          aria-label="Draggable items"
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDropBank}
        >
          <div className="lab-col-head">Items to place ({unplaced.length} left)</div>
          {unplaced.length === 0 ? (
            <div className="lab-empty">All cards placed — check your answers or tap any slot to adjust.</div>
          ) : (
            <div className="lab-chips">
              {unplaced.map((itemIdx) => (
                <button
                  key={itemIdx}
                  type="button"
                  draggable
                  aria-pressed={selected === itemIdx}
                  className={'lab-chip' + (selected === itemIdx ? ' selected' : '')}
                  onDragStart={(e) => onDragStart(e, itemIdx)}
                  onDragEnd={() => { setDragging(null); setOverSlot(null) }}
                  onClick={() => setSelected(selected === itemIdx ? null : itemIdx)}
                >
                  <GripVertical size={15} className="lab-grip" aria-hidden="true" />
                  <span>{items[itemIdx]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lab-slots" aria-label="Target slots">
          <div className="lab-col-head">{lab.kind === 'match' ? 'Definitions & roles' : 'Execution order'}</div>
          {targets.map((target, slotIdx) => {
            const placed = slots[slotIdx]
            const status = !checked
              ? ''
              : placed === slotIdx
                ? ' right'
                : ' wrong'
            return (
              <div
                key={slotIdx}
                draggable={placed !== null}
                onDragStart={(e) => { if (placed !== null) onDragStart(e, placed) }}
                onDragEnd={() => { setDragging(null); setOverSlot(null) }}
                className={
                  'lab-slot' +
                  status +
                  (overSlot === slotIdx ? ' over' : '') +
                  (selected !== null && placed === null ? ' ready' : '')
                }
                onDragOver={(e) => { e.preventDefault(); setOverSlot(slotIdx) }}
                onDragLeave={() => setOverSlot((cur) => (cur === slotIdx ? null : cur))}
                onDrop={(e) => onDropSlot(e, slotIdx)}
              >
                <button
                  type="button"
                  className="lab-slot-btn"
                  aria-label={`${target}: ${placed !== null ? items[placed] : 'empty slot'}`}
                  onClick={() => {
                    if (selected !== null) {
                      placeItem(selected, slotIdx)
                    } else if (placed !== null) {
                      removeFromSlot(slotIdx)
                    }
                  }}
                >
                  <span className="lab-target">{target}</span>
                  <span className={'lab-drop-val' + (placed !== null ? ' filled' : '')}>
                    {placed !== null ? (
                      <>
                        <span>{items[placed]}</span>
                        {checked && placed === slotIdx && <Check size={15} className="mint" aria-hidden="true" />}
                      </>
                    ) : (
                      'Drop or click to place here'
                    )}
                  </span>
                </button>
              </div>
            )
          })}
        </div>
      </div>

      {checked && (
        <p role="status" className="lab-feedback">
          <b className={allCorrect ? 'mint' : 'gold'}>
            {allCorrect ? 'Verified. ' : 'Not quite yet. '}
          </b>
          {allCorrect
            ? lab.why
            : 'Check the highlighted slots, drag or click any placed card to move it back, and re-test.'}
        </p>
      )}

      <div className="between wraprow">
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="link" onClick={resetLab}>
            <RotateCcw size={15} /> Reset
          </button>
          {checked && !allCorrect && attempts >= 1 && (
            <button type="button" className="link" onClick={showSolution}>
              <Sparkles size={15} /> Show solution
            </button>
          )}
        </div>
        <div className="row" style={{ gap: 10 }}>
          {!allCorrect && (
            <button type="button" className="link" onClick={onContinue}>
              Skip lab <ArrowRight size={15} />
            </button>
          )}
          {checked && allCorrect ? (
            <button type="button" className="btn" onClick={onContinue}>
              Continue briefing <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              disabled={!allFilled}
              onClick={checkAnswers}
            >
              Check answers <Check size={16} />
            </button>
          )}
        </div>
      </div>

      {expanded && (
        <button aria-label="Exit full screen" onClick={onExitFullscreen} className="exit-film">
          <Minimize />
        </button>
      )}
    </div>
  )
}
