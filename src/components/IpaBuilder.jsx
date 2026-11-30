import { useState, useEffect, useRef } from 'react'
import s from './IpaBuilder.module.css'

const CMD_DIR  = 'cd mobile-app'
const CMD_LOGIN = 'npx eas login'
const CMD_BUILD = 'eas build --platform ios --profile preview'

function CopyCmd({ cmd }) {
  const [ok, setOk] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(cmd)
    setOk(true)
    setTimeout(() => setOk(false), 1800)
  }
  return (
    <div className={s.cmdRow}>
      <code className={s.cmdCode}>$ {cmd}</code>
      <button className={`btn btn-ghost btn-sm ${s.cmdCopy}`} onClick={copy}>
        {ok ? '✓' : 'Copiar'}
      </button>
    </div>
  )
}

export default function IpaBuilder() {
  const [profile, setProfile] = useState('preview')
  const [buildStatus, setBuildStatus] = useState('idle')
  const [buildLogs, setBuildLogs] = useState([])
  const [buildUrl, setBuildUrl] = useState(null)
  const [authError, setAuthError] = useState(false)
  const logRef = useRef(null)

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight
  }, [buildLogs])

  const copyUrl = async (key, url) => {
    await navigator.clipboard.writeText(url)
    setCopied(key)
    setTimeout(() => setCopied(null), 1800)
  }

  const startBuild = async () => {
    setBuildStatus('running')
    setBuildLogs([])
    setBuildUrl(null)
    setAuthError(false)
    try {
      const res = await fetch('/api/build/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile })
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error al iniciar build')
      setBuildLogs(l => [...l, { type: 'ok', msg: `Build iniciado (${profile})` }])
    } catch (e) {
      setBuildStatus('error')
      setBuildLogs(l => [...l, { type: 'err', msg: e.message }])
    }
  }

  useEffect(() => {
    if (buildStatus !== 'running') return
    const es = new EventSource('/api/build/stream')
    es.onmessage = (e) => {
      const data = JSON.parse(e.data)
      if (data.type === 'log') {
        setBuildLogs(l => [...l, { type: 'log', msg: data.msg }])
        if (data.msg.includes('eas login') || data.msg.includes('user account is required')) {
          setAuthError(true)
        }
      }
      if (data.type === 'success') {
        setBuildStatus('success')
        setBuildUrl(data.url)
        setBuildLogs(l => [...l, { type: 'ok', msg: '✓ Build completado' }])
        es.close()
      }
      if (data.type === 'error') {
        setBuildStatus('error')
        setBuildLogs(l => [...l, { type: 'err', msg: data.msg }])
        es.close()
      }
    }
    es.onerror = () => es.close()
    return () => es.close()
  }, [buildStatus])

  const statusColor = { idle: 'var(--text-muted)', running: 'var(--amber)', success: 'var(--green)', error: 'var(--red)' }
  const statusLabel = { idle: 'En espera', running: '⚙ Compilando...', success: '✓ Listo', error: '✗ Error' }

  return (
    <div className={`card ${s.wrap}`}>
      <div className={s.header}>
        <div className="card-title" style={{ marginBottom: 0 }}>Generador de .ipa</div>
        <div className={s.statusChip} style={{ color: statusColor[buildStatus] }}>
          {buildStatus === 'running' && <span className={s.spinner} />}
          {statusLabel[buildStatus]}
        </div>
      </div>

      <div className={s.body}>

        {/* ── STEP 0: Expo login ─────────────────────── */}
        <div className={s.section}>
          <div className={s.sectionLabel}>0. Prerequisito — Login a Expo</div>
          <div className={s.prereqBox}>
            <div className={s.prereqText}>
              Necesitas una cuenta en{' '}
              <a href="https://expo.dev" target="_blank" rel="noreferrer" className={s.expoLink}>expo.dev</a>
              {' '}(gratis). Luego corre estos comandos <strong>una sola vez</strong> en tu terminal:
            </div>
            <CopyCmd cmd={CMD_DIR} />
            <CopyCmd cmd={CMD_LOGIN} />
          </div>

          {authError && (
            <div className={s.authAlert}>
              <span className={s.authAlertIcon}>⚠</span>
              <div>
                <strong>No estás logueado en Expo.</strong>
                <br />
                Abre una terminal, corre <code>cd mobile-app</code> y luego <code>npx eas login</code>, después vuelve a iniciar el build.
              </div>
            </div>
          )}
        </div>

        {/* ── STEP 1: Build ─────────────────────────── */}
        <div className={s.section}>
          <div className={s.sectionLabel}>1. Generar .ipa para AltStore</div>
          <div className={s.buildRow}>
            <div className={s.field}>
              <label className={s.fieldLabel}>Perfil de build</label>
              <select className={`input ${s.select}`} value={profile} onChange={e => setProfile(e.target.value)}>
                <option value="preview">Preview (AltStore / Sideloadly)</option>
                <option value="production">Production (App Store)</option>
              </select>
            </div>
            <button
              className={`btn btn-primary ${s.buildBtn}`}
              onClick={buildStatus === 'running' ? undefined : startBuild}
              disabled={buildStatus === 'running'}
            >
              {buildStatus === 'running' ? '⚙ Compilando...' : '🔨 Iniciar build'}
            </button>
          </div>

          {buildLogs.length > 0 && (
            <div className={s.logBox} ref={logRef}>
              {buildLogs.map((l, i) => (
                <div key={i} className={`${s.logLine} ${s['log_' + l.type]}`}>
                  <span className={s.logTime}>{new Date().toLocaleTimeString()}</span>
                  <span>{l.msg}</span>
                </div>
              ))}
            </div>
          )}

          {buildUrl && (
            <a className={s.downloadBtn} href={buildUrl} target="_blank" rel="noreferrer">
              ⬇ Descargar .ipa
            </a>
          )}
        </div>

        {/* ── Manual steps ──────────────────────────── */}
        <div className={s.manualSteps}>
          <div className={s.manualTitle}>Pasos manuales (alternativa)</div>
          <div className={s.step}>
            <div className={s.stepNum}>1</div>
            <div><div className={s.stepLabel}>Ir a la carpeta del app</div><CopyCmd cmd={CMD_DIR} /></div>
          </div>
          <div className={s.step}>
            <div className={s.stepNum}>2</div>
            <div><div className={s.stepLabel}>Login a Expo</div><CopyCmd cmd={CMD_LOGIN} /></div>
          </div>
          <div className={s.step}>
            <div className={s.stepNum}>3</div>
            <div><div className={s.stepLabel}>Iniciar build .ipa</div><CopyCmd cmd={CMD_BUILD} /></div>
          </div>
          <div className={s.altNote}>
            Después instala el .ipa con <strong>AltStore</strong> o <strong>Sideloadly</strong>
          </div>
        </div>

      </div>
    </div>
  )
}
