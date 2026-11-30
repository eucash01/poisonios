import { useState } from 'react'
import s from './TopBar.module.css'

const VIEW_LABELS = {
  dashboard: { title: 'Dashboard', sub: 'Monitoreo en tiempo real' },
  ipa:       { title: 'IPA Builder', sub: 'Compilar e instalar en iPhone' },
}

export default function TopBar({ view, connected, deviceInfo }) {
  const [now] = useState(
    new Date().toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' })
  )
  const { title, sub } = VIEW_LABELS[view] || VIEW_LABELS.dashboard

  return (
    <header className={s.bar}>
      <div className={s.left}>
        <div className={s.breadcrumb}>
          <span className={s.breadTitle}>{title}</span>
          <span className={s.breadSep}>/</span>
          <span className={s.breadSub}>{sub}</span>
        </div>
      </div>

      <div className={s.right}>
        <span className={s.date}>{now}</span>

        {deviceInfo?.model && (
          <div className={s.deviceChip}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="13" height="13">
              <rect x="5" y="2" width="14" height="20" rx="3"/>
            </svg>
            <span>{deviceInfo.model}</span>
          </div>
        )}

        <div className={`${s.pill} ${connected ? s.online : s.offline}`}>
          <div className={`${s.dot} ${connected ? s.dotOn : ''}`} />
          <span>{connected ? 'iPhone online' : 'Sin dispositivo'}</span>
        </div>
      </div>
    </header>
  )
}
