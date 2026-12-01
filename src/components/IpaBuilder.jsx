import { useState, useEffect, useRef, useCallback } from 'react'
import s from './IpaBuilder.module.css'

const POLL_MS = 8000

const STATUS_LABEL = {
  none: 'Sin builds',
  queued: 'En cola...',
  in_progress: 'Compilando en GitHub...',
  completed: null,
  idle: 'En espera',
}

const CONCLUSION_LABEL = {
  success: '✓ Build completado',
  failure: '✗ Build falló',
  cancelled: '— Cancelado',
}

function StatusChip({ status, conclusion }) {
  if (status === 'completed') {
    const color = conclusion === 'success' ? 'var(--green)' : 'var(--red)'
    return <div className={s.statusChip} style={{ color }}>{CONCLUSION_LABEL[conclusion] || conclusion}</div>
  }
  const color = status === 'in_progress' || status === 'queued' ? 'var(--amber)' : 'var(--text-muted)'
  return (
    <div className={s.statusChip} style={{ color }}>
      {(status === 'in_progress' || status === 'queued') && <span className={s.spinner} />}
      {STATUS_LABEL[status] || status}
    </div>
  )
}

export default function IpaBuilder() {
  const [run, setRun] = useState(null)
  const [building, setBuilding] = useState(false)
  const [msg, setMsg] = useState(null)
  const [error, setError] = useState(null)
  const pollRef = useRef(null)

  const fetchStatus = useCallback(async () => {
    try {
      const r = await fetch('/api/build/status')
      const data = await r.json()
      setRun(data)
      return data
    } catch { return null }
  }, [])

  useEffect(() => {
    fetchStatus()
    pollRef.current = setInterval(async () => {
      const data = await fetchStatus()
      if (data?.status === 'completed' || data?.status === 'none') {
        clearInterval(pollRef.current)
      }
    }, POLL_MS)
    return () => clearInterval(pollRef.current)
  }, [fetchStatus])

  const startBuild = async () => {
    setBuilding(true)
    setError(null)
    setMsg(null)
    try {
      const r = await fetch('/api/build/start', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Error')
      setMsg('Build enviado a GitHub Actions. Puede tardar ~20 min.')
      clearInterval(pollRef.current)
      pollRef.current = setInterval(async () => {
        const d = await fetchStatus()
        if (d?.status === 'completed') clearInterval(pollRef.current)
      }, POLL_MS)
      setTimeout(fetchStatus, 3000)
    } catch (e) {
      setError(e.message)
    } finally {
      setBuilding(false)
    }
  }

  const isRunning = run?.status === 'in_progress' || run?.status === 'queued'
  const isDone = run?.status === 'completed' && run?.conclusion === 'success'

  return (
    <div className={`card ${s.wrap}`}>
      <div className={s.header}>
        <div className="card-title" style={{ marginBottom: 0 }}>IPA Builder — GitHub Actions</div>
        {run && <StatusChip status={run.status} conclusion={run.conclusion} />}
      </div>

      <div className={s.body}>

        {/* Build button */}
        <div className={s.section}>
          <div className={s.sectionLabel}>Compilar app para iPhone (gratis, ~20 min)</div>
          <div className={s.buildRow}>
            <button
              className={`btn btn-primary ${s.buildBtn}`}
              onClick={startBuild}
              disabled={building || isRunning}
            >
              {building
                ? <><span className={s.spinner} /> Enviando...</>
                : isRunning
                  ? <><span className={s.spinner} /> Build en progreso</>
                  : <>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                      </svg>
                      Iniciar build
                    </>
              }
            </button>
            <button className="btn btn-ghost btn-sm" onClick={fetchStatus}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 0 0 4.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 0 1-15.357-2m15.357 2H15"/>
              </svg>
              Actualizar estado
            </button>
          </div>

          {msg && <div className={s.msgOk}>{msg}</div>}
          {error && <div className={s.msgErr}>{error}</div>}
        </div>

        {/* Current run info */}
        {run && run.status !== 'none' && (
          <div className={s.section}>
            <div className={s.sectionLabel}>Último build</div>
            <div className={s.runCard}>
              <div className={s.runRow}>
                <span className={s.runLabel}>Estado</span>
                <StatusChip status={run.status} conclusion={run.conclusion} />
              </div>
              {run.created_at && (
                <div className={s.runRow}>
                  <span className={s.runLabel}>Iniciado</span>
                  <span>{new Date(run.created_at).toLocaleString()}</span>
                </div>
              )}
              {run.url && (
                <div className={s.runRow}>
                  <span className={s.runLabel}>GitHub</span>
                  <a href={run.url} target="_blank" rel="noreferrer" className={s.runLink}>Ver build →</a>
                </div>
              )}
            </div>

            {isDone && (
              <div className={s.downloadSection}>
                <div className={s.downloadTitle}>Build listo — descarga tu IPA</div>
                <a
                  className={s.downloadBtn}
                  href={run.artifacts_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Descargar Poisonios-IPA
                </a>
                <div className={s.altNote}>
                  En GitHub: descarga el artifact → descomprímelo → obtienes <code>Poisonios.ipa</code>
                  <br />
                  Instala con <strong>AltStore</strong> (firma con tu Apple ID gratis)
                </div>
              </div>
            )}

            {run.status === 'completed' && run.conclusion === 'failure' && (
              <div className={s.msgErr}>El build falló. <a href={run.url} target="_blank" rel="noreferrer" style={{color:'inherit',textDecoration:'underline'}}>Ver logs en GitHub</a></div>
            )}
            {run.status === 'completed' && run.conclusion === 'cancelled' && (
              <div className={s.msgWarn}>Build cancelado. Iniciá uno nuevo con el botón.</div>
            )}
          </div>
        )}

        {/* Info box */}
        <div className={s.infoBox}>
          <div className={s.infoTitle}>¿Cómo funciona?</div>
          <div className={s.infoText}>
            Al presionar "Iniciar build", GitHub compila el app en un Mac gratuito (~20 min).
            Cuando termina, descargás el <code>.ipa</code> desde GitHub y lo instalás con <strong>AltStore</strong> usando tu Apple ID normal (sin pagar nada).
          </div>
        </div>

      </div>
    </div>
  )
}
