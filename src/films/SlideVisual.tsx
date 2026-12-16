import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react'
import type { SlideDeckItem } from './story'

type SlideVisualProps = {
  slide: SlideDeckItem
  t: number
  reduce?: boolean
  interactive?: boolean
  pinned?: number | null
  onPin?: (index: number | null) => void
}

function togglePin(current: number | null | undefined, idx: number, onPin?: (index: number | null) => void) {
  if (!onPin) return
  onPin(current === idx ? null : idx)
}

function activeIndex(total: number, t: number, interactive?: boolean, pinned?: number | null) {
  if (pinned !== undefined && pinned !== null) return Math.min(total - 1, Math.max(0, pinned))
  if (interactive) return -1
  if (total <= 1) return 0
  return Math.min(total - 1, Math.max(0, Math.floor((t / 3) * total)))
}

export function SlideVisual({ slide, t, reduce, interactive, pinned, onPin }: SlideVisualProps) {
  const pulseOn = !reduce && !interactive
  const keyActive = interactive || t >= 2.0

  return (
    <div className={'sv-board' + (interactive ? ' sv-interactive' : '')}>
      <div className="sv-head">
        <div>
          <h3>{slide.title}</h3>
          {slide.lead && <p className="sv-lead">{slide.lead}</p>}
        </div>
        <span className="sv-badge">Slide p. {slide.page}</span>
      </div>

      {slide.layout === 'steps' && (() => {
        const focus = activeIndex(slide.items.length, t, interactive, pinned)
        return (
          <div className="sv-steps" style={{ '--cols': slide.items.length } as React.CSSProperties}>
            {slide.items.map((item, i) => {
              const isFocus = focus === i
              const isPast = !interactive && pinned == null && i < focus
              const flowProgress = pulseOn && focus === i ? ((t * 2.2) % 1) : 0
              return (
                <div key={item.num + item.title} className="sv-step-wrap">
                  <button
                    type="button"
                    aria-pressed={pinned === i}
                    className={'sv-step' + (isFocus ? ' active' : isPast ? ' done' : '')}
                    onClick={() => togglePin(pinned, i, onPin)}
                  >
                    <div className="sv-step-top">
                      <span className="sv-step-num">
                        {isPast ? <CheckCircle2 size={15} /> : item.num}
                      </span>
                      <strong>{item.title}</strong>
                    </div>
                    <p>{item.body}</p>
                  </button>
                  {i < slide.items.length - 1 && (
                    <div className={'sv-arrow' + (isFocus || isPast ? ' lit' : '')} aria-hidden="true">
                      <ArrowRight size={15} />
                      {pulseOn && isFocus && (
                        <span className="sv-dot" style={{ left: `${15 + flowProgress * 70}%` }} />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )
      })()}

      {slide.layout === 'table' && (() => {
        const focus = activeIndex(slide.rows.length, t, interactive, pinned)
        return (
          <div className="sv-table-wrap">
            <table className="sv-table">
              <thead>
                <tr>
                  {slide.headers.map((h, i) => (
                    <th key={i} scope="col">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slide.rows.map((row, r) => {
                  const isFocus = focus === r
                  const isPast = !interactive && pinned == null && r < focus
                  return (
                    <tr
                      key={r}
                      className={(isFocus ? 'active' : isPast ? 'done' : '') + (onPin ? ' clickable' : '')}
                      onClick={() => togglePin(pinned, r, onPin)}
                    >
                      {row.map((cell, c) => (
                        <td key={c} className={c === row.length - 1 ? 'sv-last-col' : c === 0 ? 'sv-first-col' : ''}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )
      })()}

      {slide.layout === 'columns' && (() => {
        const leftLen = slide.columns[0]?.bullets.length ?? 0
        const rightLen = slide.columns[1]?.bullets.length ?? 0
        const total = leftLen + rightLen
        const focus = activeIndex(total, t, interactive, pinned)
        return (
          <div className="sv-columns">
            {slide.columns.map((col, ci) => (
              <div key={col.title} className={'sv-col ' + (ci === 1 ? 'alt' : 'primary')}>
                <div className="sv-col-head">{col.title}</div>
                <ul>
                  {col.bullets.map((b, bi) => {
                    const globalIdx = ci === 0 ? bi : leftLen + bi
                    const isFocus = focus === globalIdx
                    const isPast = !interactive && pinned == null && globalIdx < focus
                    return (
                      <li key={bi}>
                        <button
                          type="button"
                          aria-pressed={pinned === globalIdx}
                          className={'sv-bullet-btn' + (isFocus ? ' active' : isPast ? ' done' : '')}
                          onClick={() => togglePin(pinned, globalIdx, onPin)}
                        >
                          <span className="sv-pip" aria-hidden="true" />
                          <span>{b}</span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )
      })()}

      {slide.layout === 'cards' && (() => {
        const focus = activeIndex(slide.cards.length, t, interactive, pinned)
        const triad = slide.cards.length === 3 && !!slide.note
        const cols = slide.cards.length === 4 ? 2 : slide.cards.length >= 5 ? 3 : slide.cards.length
        return (
          <div className="sv-cards-block">
            <div
              className={'sv-cards' + (triad ? ' sv-triad' : '')}
              style={{ '--card-cols': cols } as React.CSSProperties}
            >
              {slide.cards.map((card, i) => {
                const isFocus = focus === i
                const isPast = !interactive && pinned == null && i < focus
                return (
                  <button
                    key={card.title + i}
                    type="button"
                    aria-pressed={pinned === i}
                    className={'sv-card' + (isFocus ? ' active' : isPast ? ' done' : '')}
                    onClick={() => togglePin(pinned, i, onPin)}
                  >
                    <div className="sv-card-title">
                      <span className="sv-card-idx">{String(i + 1).padStart(2, '0')}</span>
                      <strong>{card.title}</strong>
                    </div>
                    <p>{card.body}</p>
                  </button>
                )
              })}
            </div>
            {slide.note && <div className={'sv-note' + (keyActive ? ' lit' : '')}>{slide.note}</div>}
          </div>
        )
      })()}

      {slide.layout === 'bullets' && (() => {
        const focus = activeIndex(slide.bullets.length, t, interactive, pinned)
        return (
          <ul className="sv-bullets">
            {slide.bullets.map((b, i) => {
              const isFocus = focus === i
              const isPast = !interactive && pinned == null && i < focus
              return (
                <li key={i}>
                  <button
                    type="button"
                    aria-pressed={pinned === i}
                    className={'sv-bullet-btn' + (isFocus ? ' active' : isPast ? ' done' : '')}
                    onClick={() => togglePin(pinned, i, onPin)}
                  >
                    <span className="sv-pip" aria-hidden="true" />
                    <span>{b}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )
      })()}

      {slide.keyPoint && (
        <div className={'sv-keypoint' + (keyActive ? ' lit' : '')}>
          <Sparkles size={15} aria-hidden="true" />
          <div>
            <b>Key point: </b>
            {slide.keyPoint}
          </div>
        </div>
      )}
    </div>
  )
}
