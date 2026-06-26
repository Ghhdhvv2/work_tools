import { useRef, useEffect, useCallback } from 'react'
import { HOUR_START, HOUR_END, HOUR_PX, todayStr, formatTime12, formatDuration, minToY, yToMin, snapMin } from '../App'
import styles from './CalendarGrid.module.css'

// How long a finger must rest on a task before it is "picked up" for dragging.
// Below this, a touch is treated as a scroll/tap so the page can still scroll.
const DRAG_HOLD_MS = 220
// Movement (px) during the hold window that cancels the pick-up (= user is scrolling).
const MOVE_THRESHOLD = 8

export default function CalendarGrid({ tasks, currentDate, tick, onToggle, onDelete, onUpdate }) {
  const gridRef = useRef(null)
  const wrapperRef = useRef(null)
  const dragRef = useRef(null)
  const resizeRef = useRef(null)
  const previewRef = useRef(null)
  const holdRef = useRef(null)

  const gridHeight = (HOUR_END - HOUR_START) * HOUR_PX
  const isToday = currentDate === todayStr()
  const now = new Date()
  const nowMin = now.getHours() * 60 + now.getMinutes()

  useEffect(() => {
    if (isToday && wrapperRef.current) {
      const scrollTarget = Math.max(0, minToY(nowMin) - 200)
      setTimeout(() => window.scrollTo({ top: scrollTarget + wrapperRef.current.offsetTop - 100, behavior: 'smooth' }), 150)
    }
  }, [currentDate])

  function handleGridClick(e) {
    if (e.target.closest('[data-task]')) return
    if (!gridRef.current) return
    const rect = gridRef.current.getBoundingClientRect()
    const y = e.clientY - rect.top
    const min = snapMin(yToMin(y))
    const clamped = Math.max(HOUR_START * 60, Math.min((HOUR_END - 1) * 60, min))
    window.dispatchEvent(new CustomEvent('dayforge:clicktime', { detail: clamped }))
  }

  // ---- DRAG ----------------------------------------------------------------

  const onDragMove = useCallback((e) => {
    if (!dragRef.current) return
    e.preventDefault() // suppress page scroll while a task is being moved
    const { gridRect, offsetY, el, task } = dragRef.current
    const rawY = e.clientY - gridRect.top - offsetY
    const snapped = snapMin(Math.max(HOUR_START * 60, Math.min((HOUR_END * 60) - task.duration, yToMin(Math.max(0, rawY)))))
    const snapY = minToY(snapped)
    el.style.top = `${snapY}px`
    if (previewRef.current) previewRef.current.style.top = `${snapY}px`
    dragRef.current.snappedMin = snapped
  }, [])

  const onDragEnd = useCallback(() => {
    if (!dragRef.current) return
    document.removeEventListener('pointermove', onDragMove)
    document.removeEventListener('pointerup', onDragEnd)
    document.removeEventListener('pointercancel', onDragEnd)
    const { id, snappedMin, el, pointerId } = dragRef.current
    el.classList.remove(styles.dragging)
    try { el.releasePointerCapture(pointerId) } catch {}
    if (previewRef.current) previewRef.current.style.display = 'none'
    if (snappedMin !== undefined) onUpdate(id, { startMin: snappedMin })
    dragRef.current = null
  }, [onDragMove, onUpdate])

  // Actually picks the task up — shared by mouse (immediate) and touch (after hold)
  const beginDrag = useCallback((pointerId, clientY, id, task) => {
    if (!gridRef.current) return
    const gridRect = gridRef.current.getBoundingClientRect()
    const el = document.getElementById(`task-${id}`)
    if (!el) return
    const offsetY = clientY - el.getBoundingClientRect().top
    dragRef.current = { id, task, gridRect, offsetY, el, pointerId, snappedMin: undefined }
    el.classList.add(styles.dragging)
    if (navigator.vibrate) navigator.vibrate(10) // subtle "picked up" cue on mobile
    if (previewRef.current) {
      previewRef.current.style.display = 'block'
      previewRef.current.style.height = `${(task.duration / 60) * HOUR_PX}px`
      previewRef.current.style.top = `${minToY(task.startMin)}px`
    }
    try { el.setPointerCapture(pointerId) } catch {}
    document.addEventListener('pointermove', onDragMove, { passive: false })
    document.addEventListener('pointerup', onDragEnd)
    document.addEventListener('pointercancel', onDragEnd)
  }, [onDragMove, onDragEnd])

  const clearHold = useCallback(() => {
    if (!holdRef.current) return
    clearTimeout(holdRef.current.timer)
    holdRef.current.cleanup()
    holdRef.current = null
  }, [])

  const onTaskPointerDown = useCallback((e, id) => {
    if (e.target.closest('[data-resize]')) return  // resize handle manages itself
    if (e.target.closest('[data-action]')) return  // let the done/delete buttons fire
    const task = tasks.find(t => t.id === id)
    if (!task) return

    if (e.pointerType === 'mouse') {
      if (e.button !== 0) return
      e.preventDefault()
      beginDrag(e.pointerId, e.clientY, id, task)
      return
    }

    // Touch / pen: wait for a short hold. If the finger moves first, it's a
    // scroll, so we bail out and let the browser scroll the page normally.
    const startX = e.clientX, startY = e.clientY, pointerId = e.pointerId

    const onHoldMove = (ev) => {
      if (Math.abs(ev.clientY - startY) > MOVE_THRESHOLD || Math.abs(ev.clientX - startX) > MOVE_THRESHOLD) {
        clearHold()
      }
    }
    const cleanup = () => {
      document.removeEventListener('pointermove', onHoldMove)
      document.removeEventListener('pointerup', cleanup)
      document.removeEventListener('pointercancel', cleanup)
    }
    const timer = setTimeout(() => {
      cleanup()
      holdRef.current = null
      beginDrag(pointerId, startY, id, task)
    }, DRAG_HOLD_MS)

    holdRef.current = { timer, cleanup }
    document.addEventListener('pointermove', onHoldMove, { passive: true })
    document.addEventListener('pointerup', cleanup)
    document.addEventListener('pointercancel', cleanup)
  }, [tasks, beginDrag, clearHold])

  // ---- RESIZE --------------------------------------------------------------

  const onResizeMove = useCallback((e) => {
    if (!resizeRef.current) return
    e.preventDefault()
    const { task, el, startY, origDuration } = resizeRef.current
    const deltaMins = ((e.clientY - startY) / HOUR_PX) * 60
    const clamped = Math.min(snapMin(Math.max(15, origDuration + deltaMins)), (HOUR_END * 60) - task.startMin)
    el.style.height = `${(clamped / 60) * HOUR_PX}px`
    resizeRef.current.newDuration = clamped
  }, [])

  const onResizeEnd = useCallback(() => {
    if (!resizeRef.current) return
    document.removeEventListener('pointermove', onResizeMove)
    document.removeEventListener('pointerup', onResizeEnd)
    document.removeEventListener('pointercancel', onResizeEnd)
    const { id, newDuration, el, pointerId } = resizeRef.current
    try { el.releasePointerCapture(pointerId) } catch {}
    if (newDuration !== undefined) onUpdate(id, { duration: newDuration })
    resizeRef.current = null
  }, [onResizeMove, onUpdate])

  const startResize = useCallback((e, id) => {
    e.preventDefault(); e.stopPropagation()
    const task = tasks.find(t => t.id === id)
    if (!task) return
    const el = document.getElementById(`task-${id}`)
    resizeRef.current = { id, task, el, startY: e.clientY, origDuration: task.duration, pointerId: e.pointerId, newDuration: undefined }
    try { el.setPointerCapture(e.pointerId) } catch {}
    document.addEventListener('pointermove', onResizeMove, { passive: false })
    document.addEventListener('pointerup', onResizeEnd)
    document.addEventListener('pointercancel', onResizeEnd)
  }, [tasks, onResizeMove, onResizeEnd])

  // --------------------------------------------------------------------------

  const hourLines = []
  for (let h = HOUR_START; h < HOUR_END; h++) {
    const y = (h - HOUR_START) * HOUR_PX
    const ap = h >= 12 ? 'PM' : 'AM'
    const h12 = h % 12 || 12
    const isCurrent = isToday && nowMin >= h * 60 && nowMin < (h + 1) * 60
    hourLines.push(
      <div key={h} className={styles.hourLine} style={{ top: y }}>
        <span className={`${styles.hourLabel} ${isCurrent ? styles.currentHour : ''}`}>{h12} {ap}</span>
      </div>
    )
  }
  hourLines.push(<div key="end" className={styles.hourLine} style={{ top: gridHeight }} />)

  const showNow = isToday && nowMin >= HOUR_START * 60 && nowMin < HOUR_END * 60

  return (
    <div className={styles.calendarGrid} ref={wrapperRef}>
      <div className={styles.calendarInner} style={{ height: gridHeight }} ref={gridRef} onClick={handleGridClick}>
        {hourLines}
        {showNow && <div className={styles.nowLine} style={{ top: minToY(nowMin) }} />}
        <div ref={previewRef} className={styles.dropPreview} style={{ display: 'none' }} />
        {tasks.length === 0 && (
          <div className={styles.emptyOverlay}>
            <p>No tasks yet — add one above to start planning your day.</p>
          </div>
        )}
        {tasks.map(t => {
          const top = minToY(t.startMin)
          const height = (t.duration / 60) * HOUR_PX
          const sizeClass = height < 30 ? styles.tiny : height < 50 ? styles.compact : ''
          const endMin = t.startMin + t.duration
          return (
            <div
              key={t.id} id={`task-${t.id}`} data-task={t.id}
              className={[styles.taskBlock, styles[`cat-${t.cat}`], t.completed ? styles.completed : '', sizeClass].filter(Boolean).join(' ')}
              style={{ top, height }}
              onPointerDown={e => onTaskPointerDown(e, t.id)}
            >
              <div className={styles.taskAccent} />
              <div className={styles.taskName}>{t.name}</div>
              <div className={styles.taskMeta}>{formatTime12(t.startMin)} — {formatTime12(endMin)} · {formatDuration(t.duration)}</div>
              <div className={styles.taskActions}>
                <button data-action className={`${styles.iconBtn} ${styles.doneBtn}`} onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); onToggle(t.id) }} title={t.completed ? 'Undo' : 'Done'}>{t.completed ? '↩' : '✓'}</button>
                <button data-action className={`${styles.iconBtn} ${styles.delBtn}`} onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); onDelete(t.id) }} title="Delete">✕</button>
              </div>
              <div data-resize className={styles.resizeHandle} onPointerDown={e => startResize(e, t.id)} />
            </div>
          )
        })}
      </div>
    </div>
  )
}