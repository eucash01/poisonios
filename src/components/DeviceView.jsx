import { useRef } from 'react'
import s from './DeviceView.module.css'

const CamIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
    <circle cx="12" cy="13" r="4"/>
  </svg>
)

export default function DeviceView({ connected, currentFrame, streaming, onStartStream, onStopStream, deviceInfo, battery, onTap, onSetBrightness, clipboard, onRequestClipboard }) {
  const imgRef = useRef(null)

  const handleStreamClick = (e) => {
    if (!streaming || !onTap || !imgRef.current) return
    const rect = imgRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    onTap(Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y)))
  }

  return (
    <div className={s.wrap}>
      {/* Phone frame */}
      <div className={s.phoneWrap}>
        <div className={s.phone}>
          <div className={s.notch} />
          <div className={s.screen}>
            {streaming && currentFrame ? (
              <img
                ref={imgRef}
                src={currentFrame}
                className={`${s.streamImg} ${s.streamClickable}`}
                alt=""
                onClick={handleStreamClick}
                title="Haz clic para enviar tap al iPhone"
              />
            ) : (
              <div className={s.noStream}>
                <div className={s.noStreamIcon}><CamIcon /></div>
                <div className={s.noStreamTitle}>SIN STREAM ACTIVO</div>
                <div className={s.noStreamSub}>Activa el stream de cámara desde el panel</div>
              </div>
            )}
          </div>
          <div className={s.homeBar} />
        </div>
      </div>

      {/* Control panel */}
      <div className={s.panel}>
        <div className={`${s.controlPill} ${connected ? s.pillOn : s.pillOff}`}>
          <span className={s.pillDot} />
          CONTROL
        </div>

        <div className={s.streamRow}>
          <button
            className={`btn ${streaming ? 'btn-red' : 'btn-primary'} ${s.streamBtn}`}
            onClick={streaming ? onStopStream : onStartStream}
            disabled={!connected}
          >
            {streaming ? 'Detener stream' : 'Iniciar cámara'}
          </button>
          {streaming && (
            <div className={s.liveChip}>
              <span className={s.liveDot} />
              EN VIVO
            </div>
          )}
        </div>

        {streaming && (
          <div className={s.tapHint}>
            👆 Haz clic en el stream para enviar un tap al iPhone
          </div>
        )}

        {/* Brightness control */}
        {connected && (
          <div className={`card ${s.infoCard}`}>
            <div className="card-title">Control de pantalla</div>
            <div className={s.brightnessRow}>
              <span style={{ fontSize: 11, color: 'var(--text-soft)' }}>🌙 Brillo</span>
              <input
                type="range" min="0" max="1" step="0.05"
                defaultValue="0.8"
                className={s.slider}
                onChange={e => onSetBrightness?.(parseFloat(e.target.value))}
              />
              <span style={{ fontSize: 11, color: 'var(--text-soft)' }}>☀️</span>
            </div>
          </div>
        )}

        {/* Clipboard */}
        {connected && (
          <div className={`card ${s.infoCard}`}>
            <div className={s.clipboardHeader}>
              <div className="card-title" style={{ marginBottom: 0 }}>📋 Portapapeles</div>
              <button className="btn btn-primary btn-sm" onClick={onRequestClipboard}>Leer</button>
            </div>
            {clipboard != null ? (
              <div className={s.clipboardText}>{clipboard || <em style={{ color: 'var(--text-muted)' }}>Vacío</em>}</div>
            ) : (
              <div className={s.clipboardEmpty}>Presiona "Leer" para ver el portapapeles del iPhone</div>
            )}
          </div>
        )}

        {deviceInfo ? (
          <div className={`card ${s.infoCard}`}>
            <div className="card-title">Dispositivo conectado</div>
            <div className={s.infoRow}><span>Modelo</span><span>{deviceInfo.model}</span></div>
            <div className={s.infoRow}><span>Sistema</span><span>{deviceInfo.os}</span></div>
            <div className={s.infoRow}><span>Red</span><span>{deviceInfo.network || '—'}</span></div>
            <div className={s.infoRow}><span>Zona</span><span>{deviceInfo.timezone || '—'}</span></div>
            {battery != null && (
              <div className={s.infoRow}>
                <span>Batería</span>
                <span className={battery.level < 20 ? s.red : battery.charging ? s.green : ''}>{battery.level}%{battery.charging ? ' ⚡' : ''}</span>
              </div>
            )}
          </div>
        ) : (
          <div className={s.waiting}>
            <div className={s.waitingDot} />
            <span>Esperando que el iPhone se conecte...</span>
          </div>
        )}

        {!connected && (
          <div className={s.hint}>
            Instala la app en tu iPhone y conecta al servidor para activar el stream
          </div>
        )}
      </div>
    </div>
  )
}
