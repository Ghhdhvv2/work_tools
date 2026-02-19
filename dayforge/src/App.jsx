import { useState, useEffect, useCallback } from 'react'
import styles from './App.module.css'
import Header from './components/Header'
import StatsStrip from './components/StatsStrip'
import AddTaskPanel from './components/AddTaskPanel'
import CalendarGrid from './components/CalendarGrid'

export const HOUR_START = 5
export const HOUR_END = 24
export const HOUR_PX = 72
export const SNAP_MINUTES = 15

export function todayStr() { return new Date().toISOString().slice(0, 10) }
export function formatTime12(min) {
  let h = Math.floor(min / 60), m = min % 60
  const ap = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return m ? `${h}:${String(m).padStart(2,'0')} ${ap}` : `${h} ${ap}`
}
export function formatDuration(mins) {
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60), m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h`
}
export function minToY(min) { return ((min - HOUR_START * 60) / 60) * HOUR_PX }
export function yToMin(y) { return (y / HOUR_PX) * 60 + HOUR_START * 60 }
export function snapMin(min) { return Math.round(min / SNAP_MINUTES) * SNAP_MINUTES }

function genId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7) }
function loadAllTasks() { try { return JSON.parse(localStorage.getItem('dayforge_tasks') || '{}') } catch { return {} } }
function saveAllTasks(data) { localStorage.setItem('dayforge_tasks', JSON.stringify(data)) }

export default function App() {
  const [currentDate, setCurrentDate] = useState(todayStr)
  const [allTasks, setAllTasks] = useState(loadAllTasks)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60000)
    return () => clearInterval(id)
  }, [])

  const tasks = (allTasks[currentDate] || []).slice().sort((a, b) => a.startMin - b.startMin)

  const setTasks = useCallback((updatedTasks) => {
    setAllTasks(prev => {
      const next = { ...prev, [currentDate]: updatedTasks }
      saveAllTasks(next)
      return next
    })
  }, [currentDate])

  function addTask({ name, startMin, duration, cat }) {
    setTasks([...tasks, { id: genId(), name, startMin, duration, cat, completed: false }])
  }
  function toggleTask(id) { setTasks(tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t)) }
  function deleteTask(id) { setTasks(tasks.filter(t => t.id !== id)) }
  function updateTask(id, changes) { setTasks(tasks.map(t => t.id === id ? { ...t, ...changes } : t)) }

  const total = tasks.length
  const done = tasks.filter(t => t.completed).length
  const totalMins = tasks.reduce((s, t) => s + t.duration, 0)
  const freeMins = Math.max(0, (HOUR_END - HOUR_START) * 60 - totalMins)

  return (
    <div className={styles.app}>
      <Header currentDate={currentDate} onDateChange={setCurrentDate} />
      <StatsStrip total={total} done={done} totalMins={totalMins} freeMins={freeMins} />
      <AddTaskPanel onAdd={addTask} />
      <CalendarGrid tasks={tasks} currentDate={currentDate} tick={tick} onToggle={toggleTask} onDelete={deleteTask} onUpdate={updateTask} />
    </div>
  )
}
