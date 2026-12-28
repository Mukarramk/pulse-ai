import { useMemo, useState } from 'react'
import Link from 'next/link'
import styles from '../styles/trackers.module.css'

const FILTERS = [
  { value: 'all', label: 'All records' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed / resolved' },
  { value: 'other', label: 'Disputed / other' },
]

const ACTIVE_STATUSES = new Set([
  'consultation_open', 'proposed', 'under_review', 'enacted', 'in_force',
  'investigation', 'enforcement_action'
])
const COMPLETED_STATUSES = new Set(['settlement', 'resolved'])

function isActive(entry) {
  return ACTIVE_STATUSES.has(entry.status)
}

function isCompleted(entry) {
  return COMPLETED_STATUSES.has(entry.status)
}

function isOther(entry) {
  return !isActive(entry) && !isCompleted(entry)
}

function statusLabel(entry) {
  const labels = {
    consultation_open: 'Consultation open',
    proposed: 'Proposed',
    under_review: 'Under review',
    enacted: 'Enacted',
    in_force: 'In force',
    investigation: 'Investigation',
    enforcement_action: 'Enforcement action',
    settlement: 'Settlement',
    resolved: 'Resolved',
    disputed: 'Disputed',
  }
  return labels[entry.status] || 'Status under review'
}

function formatDate(value) {
  if (!value) return ''
  return new Date(value + 'T00:00:00Z').toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'
  })
}

export default function TrackerExplorer({ entries = [], emptyTitle, emptyText, accountability = false }) {
  const [filter, setFilter] = useState('all')
  const visible = useMemo(() => entries.filter(entry => {
    if (filter === 'active') return isActive(entry)
    if (filter === 'completed') return isCompleted(entry)
    if (filter === 'other') return isOther(entry)
    return true
  }), [entries, filter])

  const noRecords = entries.length === 0
  const emptyHeading = noRecords ? emptyTitle : 'No records match this filter.'
  const emptyMessage = noRecords
    ? emptyText
    : 'Try selecting “All records” to see every verified entry.'

  return (
    <section className={styles.explorer} aria-label="Tracker records">
      <div className={styles.toolbar}>
        <div>
          <p className={styles.kicker}>Verified records</p>
          <p className={styles.count}>{entries.length} {entries.length === 1 ? 'record' : 'records'} in this tracker</p>
        </div>
        <div className={styles.filters} role="group" aria-label="Filter records">
          {FILTERS.map(item => (
            <button type="button" key={item.value}
              className={filter === item.value ? styles.filterActive : styles.filter}
              onClick={() => setFilter(item.value)} aria-pressed={filter === item.value}>
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length ? (
        <div className={styles.records}>
          {visible.map(entry => (
            <article className={styles.record} key={entry.id} id={entry.id}>
              <div className={styles.recordTop}>
                <span className={styles.status}>{statusLabel(entry)}</span>
                <span className={styles.date}>{formatDate(entry.announcedAt)}</span>
              </div>
              <h2 className={styles.recordTitle}>{entry.title}</h2>
              <p className={styles.authority}>{entry.authority}</p>
              {entry.stage ? <p className={styles.stage}>{entry.stage}</p> : null}
              <p className={styles.summary}>{entry.summary}</p>
              {entry.whyItMatters ? (
                <div className={styles.impact}>
                  <p className={styles.kicker}>Why it matters</p>
                  <p>{entry.whyItMatters}</p>
                </div>
              ) : null}
              <div className={styles.recordMeta}>
                {entry.deadline ? <span>Response deadline: <strong>{formatDate(entry.deadline)}</strong></span> : null}
                {entry.scope ? <span>{entry.scope}</span> : null}
                <span>Verified {formatDate(entry.lastVerifiedAt)}</span>
              </div>
              <p className={styles.legalStatus}>{entry.legalStatus}</p>
              <div className={styles.source}>
                <span>Primary source</span>
                <a href={entry.sourceUrl} target="_blank" rel="noopener noreferrer">{entry.sourceTitle || 'Open official source'} ↗</a>
              </div>
              {Array.isArray(entry.updates) && entry.updates.length ? (
                <details className={styles.history}>
                  <summary>Update history ({entry.updates.length})</summary>
                  <ol>
                    {entry.updates.map((update, index) => (
                      <li key={entry.id + '-update-' + index}>
                        <time dateTime={update.date}>{formatDate(update.date)}</time>
                        <strong>{update.label}</strong>
                        <span>{update.detail}</span>
                      </li>
                    ))}
                  </ol>
                </details>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className={styles.empty} role="status" aria-live="polite">
          <p className={styles.kicker}>Editorial standard first</p>
          <h2>{emptyHeading}</h2>
          <p>{emptyMessage}</p>
        </div>
      )}
      <p className={styles.disclaimer}>
        {accountability
          ? 'This tracker records documented public developments. Inclusion is not a finding of wrongdoing, and an investigation or allegation is not a determination of liability.'
          : 'This tracker is informational, not legal advice. A proposal, consultation or guideline is not automatically binding law. Always check the linked primary document for the current position.'}
      </p>
      <p className={styles.back}><Link href="/trackers">← All PulseAI trackers</Link></p>
    </section>
  )
}
