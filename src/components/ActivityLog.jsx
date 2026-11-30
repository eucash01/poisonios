import { useRef, useEffect } from 'react'
import s from './ActivityLog.module.css'

const typeClass = { ok: s.ok, info: s.info, warn: s.warn, sys: s.sys }

export default function ActivityLog({ logs }) {
  const ref = useRef(null)

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [logs])

  return (
    <div className="card">
      <div className="card-title">Actividad</div>
      <div className={s.log} ref={ref}>
        {logs.length === 0 && (
          <span className={s.empty}>Esperando eventos...</span>
        )}
        {logs.map((l, i) => (
          <div key={i} className={`${s.entry} ${typeClass[l.type] || ''}`}>
            <span className={s.time}>{l.t}</span>
            <span className={s.msg}>{l.msg}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
