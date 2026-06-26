import { useRef } from 'react'
import { todayStr } from '../App'
import styles from './Header.module.css'

function formatDateLabel(dateStr) {
  const d = new Date(dateStr + 'T12:00:00')
  const today = todayStr()
  const tmrw = new Date(); tmrw.setDate(tmrw.getDate() + 1)
  const yest = new Date(); yest.setDate(yest.getDate() - 1)
  let prefix = ''
  if (dateStr === today) prefix = 'Today · '
  else if (dateStr === tmrw.toISOString().slice(0,10)) prefix = 'Tomorrow · '
  else if (dateStr === yest.toISOString().slice(0,10)) prefix = 'Yesterday · '
  return prefix + d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
}

function offsetDate(dateStr, delta) {
  const d = new Date(dateStr + 'T12:00:00')
  d.setDate(d.getDate() + delta)
  return d.toISOString().slice(0, 10)
}

export default function Header({ currentDate, onDateChange }) {
  const pickerRef = useRef(null)

  function pickDate() {
    const p = pickerRef.current
    p.value = currentDate
    p.style.pointerEvents = 'auto'
    p.showPicker?.()
    p.focus()
    p.click()
  }

  return (
    <div className={styles.header}>
      <div className={styles.headerLeft}>
        <h1 className={styles.title}>Dayforge</h1>
        <p className={styles.subtitle}>Plan your day, hour by hour. Drag tasks to reschedule — long-press to pick one up on mobile.</p>
      </div>
      <div className={styles.dateNav}>
        <button onClick={() => onDateChange(offsetDate(currentDate, -1))}>‹</button>
        <button className={styles.todayBtn} onClick={() => onDateChange(todayStr())}>Today</button>
        <div className={styles.dateLabel} onClick={pickDate}>{formatDateLabel(currentDate)}</div>
        <button onClick={() => onDateChange(offsetDate(currentDate, 1))}>›</button>
        <input
          ref={pickerRef}
          type="date"
          style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
          onChange={e => { if (e.target.value) onDateChange(e.target.value); e.target.style.pointerEvents = 'none' }}
        />
      </div>
    </div>
  )
}