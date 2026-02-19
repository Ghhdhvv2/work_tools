import { formatDuration } from '../App'
import styles from './StatsStrip.module.css'

export default function StatsStrip({ total, done, totalMins, freeMins }) {
  return (
    <div className={styles.statsStrip}>
      <div className={`${styles.statCard} ${styles.accent}`}>
        <div className={styles.statVal}>{total}</div>
        <div className={styles.statLabel}>Tasks planned</div>
      </div>
      <div className={`${styles.statCard} ${styles.success}`}>
        <div className={styles.statVal}>{done}/{total}</div>
        <div className={styles.statLabel}>Completed</div>
      </div>
      <div className={styles.statCard}>
        <div className={styles.statVal}>{formatDuration(totalMins)}</div>
        <div className={styles.statLabel}>Time blocked</div>
      </div>
      <div className={styles.statCard}>
        <div className={styles.statVal}>{formatDuration(freeMins)}</div>
        <div className={styles.statLabel}>Free time</div>
      </div>
    </div>
  )
}
