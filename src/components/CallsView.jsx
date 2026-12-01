import { useState } from 'react'
import s from './CallsView.module.css'

const TYPES = {
  incoming: { label: 'Entrante', color: 'var(--green)' },
  outgoing: { label: 'Saliente', color: 'var(--accent)' },
  missed:   { label: 'Perdida',  color: 'var(--red)'   },
}

function dur(sec) {
  if (!sec) return null
  const m = Math.floor(sec / 60), s = sec % 60
  return m ? `${m}m ${s}s` : `${s}s`
}

function fmt(ts) {
  if (!ts) return '—'
  return new Date(ts).toLocaleString('es', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function CallIcon({ type }) {
  if (type === 'missed')
    return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.42 19.42 0 0 1 4.69 12a19.73 19.73 0 0 1-3.07-8.67A2 2 0 0 1 3.4 1.37C3.98 1.17 5.37 1 5.37 1"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
  if (type === 'outgoing')
    return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 2 6a2 2 0 0 1 2-2M15 7l5-5M15 7h5V2"/></svg>
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 2 6a2 2 0 0 1 2-2M20 2L15 7M15 2h5v5"/></svg>
}

export default function CallsView({ calls, onRequest, loading, disabled, activeCall }) {
  const [filter, setFilter] = useState('all')

  const list = !calls ? [] : calls.filter(c => filter === 'all' || c.type === filter)

  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <div className={s.headerLeft}>
          <div className="card-title" style={{ marginBottom: 0 }}>Llamadas</div>
          {activeCall && (
            <div className={s.activeCall}>
              <span className={s.activeCallDot} />
              {activeCall.state === 'incoming' ? `Entrante: ${activeCall.number || '—'}` : `En llamada: ${activeCall.number || '—'}`}
            </div>
          )}
        </div>
        <button className="btn btn-primary btn-sm" onClick={onRequest} disabled={disabled || loading}>
          {loading && <span className={s.spinner} />}
          {loading ? 'Cargando...' : calls ? 'Actualizar' : 'Cargar historial'}
        </button>
      </div>

      {calls ? (
        <>
          <div className={s.filterRow}>
            {['all', 'incoming', 'outgoing', 'missed'].map(f => (
              <button key={f} className={`${s.filterBtn} ${filter === f ? s.filterActive : ''}`} onClick={() => setFilter(f)}>
                {f === 'all' ? `Todas (${calls.length})` : f === 'incoming' ? 'Entrantes' : f === 'outgoing' ? 'Salientes' : 'Perdidas'}
              </button>
            ))}
          </div>
          <div className={s.list}>
            {list.length === 0 && <div className={s.empty}>Sin llamadas</div>}
            {list.map((c, i) => {
              const t = TYPES[c.type] || TYPES.incoming
              return (
                <div key={i} className={s.row}>
                  <div className={s.iconCol} style={{ color: t.color }}><CallIcon type={c.type} /></div>
                  <div className={s.info}>
                    <div className={s.name}>{c.name || c.number || 'Desconocido'}</div>
                    {c.name && c.number && <div className={s.number}>{c.number}</div>}
                  </div>
                  <div className={s.meta}>
                    <div className={s.date}>{fmt(c.date)}</div>
                    <div className={s.type} style={{ color: t.color }}>
                      {t.label}{dur(c.duration) ? ` · ${dur(c.duration)}` : ''}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        <div className={s.placeholder}>
          <PhoneIcon />
          <div className={s.placeholderTitle}>Historial no sincronizado</div>
          <div className={s.placeholderSub}>
            {disabled
              ? 'Esperando conexión del iPhone...'
              : 'Presiona "Cargar historial" para sincronizar llamadas'}
          </div>
          <div className={s.iosNote}>
            iOS no expone el historial de llamadas a apps de terceros. El iPhone debe enviarlos activamente desde la app Poisonios.
          </div>
        </div>
      )}
    </div>
  )
}

const PhoneIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.42C1.6 2.3 2.47 1.4 3.58 1.4h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>
  </svg>
)
