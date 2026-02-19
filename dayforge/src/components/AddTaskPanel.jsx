import { useState, useEffect } from 'react'
import styles from './AddTaskPanel.module.css'

const initialHour = () => {
  const h = Math.min(new Date().getHours() + 1, 23)
  return `${String(h).padStart(2,'0')}:00`
}

export default function AddTaskPanel({ onAdd }) {
  const [name, setName] = useState('')
  const [start, setStart] = useState(initialHour)
  const [duration, setDuration] = useState('30')
  const [cat, setCat] = useState('work')

  useEffect(() => {
    function handler(e) {
      const min = e.detail
      const h = Math.floor(min / 60), m = min % 60
      setStart(`${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`)
    }
    window.addEventListener('dayforge:clicktime', handler)
    return () => window.removeEventListener('dayforge:clicktime', handler)
  }, [])

  function handleAdd() {
    if (!name.trim()) return
    const [h, m] = start.split(':').map(Number)
    onAdd({ name: name.trim(), startMin: h * 60 + m, duration: parseInt(duration), cat })
    setName('')
  }

  return (
    <div className={styles.panel}>
      <div className={styles.row}>
        <div className={`${styles.field} ${styles.grow}`}>
          <label>Task</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAdd()} placeholder="What do you need to do?" />
        </div>
        <div className={styles.field}>
          <label>Start</label>
          <input type="time" value={start} onChange={e => setStart(e.target.value)} />
        </div>
        <div className={styles.field}>
          <label>Duration</label>
          <select value={duration} onChange={e => setDuration(e.target.value)}>
            <option value="15">15 min</option>
            <option value="30">30 min</option>
            <option value="45">45 min</option>
            <option value="60">1 hr</option>
            <option value="90">1.5 hr</option>
            <option value="120">2 hr</option>
            <option value="180">3 hr</option>
            <option value="240">4 hr</option>
          </select>
        </div>
        <div className={styles.field}>
          <label>Category</label>
          <select value={cat} onChange={e => setCat(e.target.value)}>
            <option value="work">💼 Work</option>
            <option value="personal">👤 Personal</option>
            <option value="health">💪 Health</option>
            <option value="errand">🏃 Errand</option>
            <option value="other">📌 Other</option>
          </select>
        </div>
        <div className={styles.field}>
          <label>&nbsp;</label>
          <button className={styles.btnPrimary} onClick={handleAdd}>+ Add</button>
        </div>
      </div>
    </div>
  )
}
