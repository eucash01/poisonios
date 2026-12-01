import { useRef, useState, useCallback, useEffect } from 'react'
import s from './DeviceView.module.css'
import ContactsView from './ContactsView.jsx'
import CallsView from './CallsView.jsx'
import MessagesView from './MessagesView.jsx'
import MediaView from './MediaView.jsx'
import SensorsView from './SensorsView.jsx'
import ActivityLog from './ActivityLog.jsx'

/* ── tiny SVG helper ─────────────────── */
function Ico({ d, size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

/* ── Apple logo ──────────────────────── */
const AppleLogo = ({ size = 16 }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size}>
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
  </svg>
)

/* ── Floating Widget ─────────────────── */
function WidgetPanel({ id, title, icon, onClose, children, initialX = 80, initialY = 40, zIndex, onFocus, canvasRef }) {
  const [pos, setPos]         = useState({ x: initialX, y: initialY })
  const [minimized, setMin]   = useState(false)
  const dragRef               = useRef(null)
  const panelRef              = useRef(null)

  const startDrag = useCallback((e) => {
    if (e.target.closest('button, input, textarea, select, a')) return
    e.preventDefault()
    onFocus?.()
    dragRef.current = { ox: e.clientX - pos.x, oy: e.clientY - pos.y }

    const move = (e) => {
      if (!dragRef.current) return
      let nx = e.clientX - dragRef.current.ox
      let ny = e.clientY - dragRef.current.oy
      // clamp to canvas bounds
      if (canvasRef?.current && panelRef?.current) {
        const cr = canvasRef.current.getBoundingClientRect()
        const pr = panelRef.current.getBoundingClientRect()
        nx = Math.max(0, Math.min(nx, cr.width - pr.width))
        ny = Math.max(0, Math.min(ny, cr.height - pr.height))
      }
      setPos({ x: nx, y: ny })
    }
    const up = () => {
      dragRef.current = null
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }, [pos, onFocus, canvasRef])

  return (
    <div
      ref={panelRef}
      className={s.widget}
      style={{ left: pos.x, top: pos.y, zIndex }}
      onMouseDown={onFocus}
    >
      <div className={s.wHeader} onMouseDown={startDrag}>
        <span className={s.wDrag}>⠿</span>
        <span className={s.wIcon}>{icon}</span>
        <span className={s.wTitle}>{title}</span>
        <div className={s.wActions}>
          <button className={s.wBtn} onClick={() => setMin(m => !m)} title={minimized ? 'Expandir' : 'Minimizar'}>
            {minimized ? '□' : '—'}
          </button>
          <button className={`${s.wBtn} ${s.wBtnClose}`} onClick={onClose} title="Cerrar">×</button>
        </div>
      </div>
      {!minimized && <div className={s.wBody}>{children}</div>}
    </div>
  )
}

/* ── Swipe layer ─────────────────────── */
function SwipeLayer({ streaming, onTap, onSwipe }) {
  const startRef = useRef(null)
  if (!streaming) return null
  const onDown = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    startRef.current = { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height, rect }
  }
  const onUp = (e) => {
    if (!startRef.current) return
    const { rect } = startRef.current
    const ex = (e.clientX - rect.left) / rect.width
    const ey = (e.clientY - rect.top) / rect.height
    const dx = ex - startRef.current.x, dy = ey - startRef.current.y
    const dist = Math.sqrt(dx*dx + dy*dy)
    if (dist < 0.025) onTap?.(startRef.current.x, startRef.current.y)
    else {
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')
      onSwipe?.({ type: 'swipe', dir, x0: startRef.current.x, y0: startRef.current.y, x1: ex, y1: ey })
    }
    startRef.current = null
  }
  return <div className={s.swipeLayer} onMouseDown={onDown} onMouseUp={onUp} />
}

/* ── Launcher button ─────────────────── */
function LBtn({ icon, label, active, disabled, onClick, hasAlert }) {
  return (
    <button
      className={`${s.lBtn} ${active ? s.lBtnActive : ''} ${disabled ? s.lBtnDis : ''}`}
      onClick={disabled ? undefined : onClick}
      title={label}
      style={{ position: 'relative' }}
    >
      <span className={s.lBtnIco}>{icon}</span>
      <span className={s.lBtnLbl}>{label}</span>
      {hasAlert && <span className={s.lBtnAlert} />}
    </button>
  )
}

/* ── Main DeviceView ─────────────────── */
export default function DeviceView({
  connected, currentFrame, streaming, onStartStream, onStopStream,
  deviceInfo, battery, location,
  onTap, onSwipe, onKeyboard, onSetBrightness,
  clipboard, onRequestClipboard,
  onRequestLocation, onAlert, onVibrate, onRequestPhoto,
  contacts, loadingContacts, onRequestContacts,
  photos, loadingPhotos, onRequestPhotos,
  sensors, sensorsStreaming, onStartSensors, onStopSensors,
  calls, loadingCalls, onRequestCalls, activeCall,
  messages, onCompose,
  logs,
  onBack,
}) {
  const imgRef = useRef(null)
  const [brightVal, setBrightVal] = useState(0.8)
  const [kbText, setKbText] = useState('')
  const [showKb, setShowKb] = useState(false)

  // Widget open state + z-index stack
  const [widgets, setWidgets] = useState({}) // id → { open, z }
  const zCounter = useRef(100)

  const openWidget = (id, action) => {
    action?.()
    setWidgets(prev => ({
      ...prev,
      [id]: { open: true, z: ++zCounter.current },
    }))
  }

  const closeWidget = (id) => setWidgets(prev => ({ ...prev, [id]: { ...prev[id], open: false } }))
  const focusWidget = (id) => setWidgets(prev => ({ ...prev, [id]: { ...prev[id], z: ++zCounter.current } }))

  const isOpen = (id) => widgets[id]?.open
  const zOf    = (id) => widgets[id]?.z || 100

  const canvasRef = useRef(null)

  // staggered initial positions (spread nicely across canvas)
  const positions = {
    cam:   { x: 24,  y: 24  },
    cont:  { x: 180, y: 60  },
    call:  { x: 24,  y: 200 },
    sms:   { x: 350, y: 24  },
    gal:   { x: 350, y: 220 },
    sens:  { x: 180, y: 240 },
    maps:  { x: 24,  y: 380 },
    clip:  { x: 350, y: 420 },
    info:  { x: 180, y: 420 },
    log:   { x: 24,  y: 560 },
  }

  const handleBright = (v) => { setBrightVal(v); onSetBrightness?.(v) }
  const sendKb = (e) => {
    if (e.key === 'Enter' && kbText.trim()) { onKeyboard?.(kbText); setKbText('') }
  }

  return (
    <div className={s.root}>

      {/* ── Top bar ─────────────────── */}
      <div className={s.topBar}>
        <button className={s.backBtn} onClick={onBack}>
          <Ico d="M15 18l-6-6 6-6" size={13} /> Dispositivos
        </button>
        <div className={s.deviceMeta}>
          <AppleLogo />
          <span className={s.metaName}>{deviceInfo?.model || 'iPhone'}</span>
          <span className={s.metaSep}>·</span>
          <span className={s.metaSub}>{deviceInfo?.os || '—'}</span>
          {battery && <span className={s.metaBatt}>{battery.level}%{battery.charging ? ' ⚡' : ''}</span>}
        </div>
        <div className={`${s.ctrlPill} ${connected ? s.pillOn : s.pillOff}`}>
          <span className={s.pillDot} /> CONTROL
        </div>
        {activeCall && (
          <div className={s.activeCallBar}>
            <span className={s.activeCallDot} />
            <span className={s.activeCallText}>
              {activeCall.state === 'incoming' ? 'ENTRANTE' : 'EN LLAMADA'}: {activeCall.number || '—'}
            </span>
          </div>
        )}
        {showKb && (
          <div className={s.kbWrap}>
            <input className={s.kbInput} placeholder="Escribe → Enter" value={kbText}
              onChange={e => setKbText(e.target.value)} onKeyDown={sendKb} autoFocus disabled={!connected} />
            <button className={s.kbClose} onClick={() => setShowKb(false)}>✕</button>
          </div>
        )}
      </div>

      {/* ── Body ────────────────────── */}
      <div className={s.body}>

        {/* Phone frame */}
        <div className={s.phoneWrap}>
          <div className={s.phone}>
            <div className={s.notch} />
            <div className={s.screen}>
              {streaming && currentFrame
                ? <img ref={imgRef} src={currentFrame} className={s.streamImg} alt="" />
                : (
                  <div className={s.noStream}>
                    <Ico d="M23 7l-7 5 7 5V7zM1 5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H1z" size={26} />
                    <div className={s.nsText}>SIN STREAM ACTIVO</div>
                    <div className={s.nsSub}>Abre el widget CAM</div>
                  </div>
                )
              }
              <SwipeLayer streaming={streaming} onTap={onTap} onSwipe={onSwipe} />
            </div>
            <div className={s.homeBar} />
          </div>
          {streaming && <div className={s.liveChip}><span className={s.liveDot}/>EN VIVO</div>}
        </div>

        {/* Widget canvas — floating panels live here */}
        <div className={s.canvas} ref={canvasRef}>
          {Object.values(widgets).every(w => !w?.open) && (
            <div className={s.canvasHint}>
              <span className={s.canvasHintIcon}>⌘</span>
              <span>Abre widgets desde el panel derecho</span>
            </div>
          )}

          {/* CAM widget */}
          {isOpen('cam') && (
            <WidgetPanel id="cam" title="CÁMARA" icon={<Ico d="M23 7l-7 5 7 5V7zM1 5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H1z" size={13}/>}
              onClose={() => closeWidget('cam')} zIndex={zOf('cam')} onFocus={() => focusWidget('cam')}
              initialX={positions.cam.x} initialY={positions.cam.y} canvasRef={canvasRef}
            >
              <div className={s.camWidget}>
                <div className={s.camPreview}>
                  {streaming && currentFrame
                    ? <img src={currentFrame} className={s.camImg} alt="" />
                    : <div className={s.camEmpty}><Ico d="M23 7l-7 5 7 5V7zM1 5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H1z" size={22}/>SIN STREAM</div>
                  }
                </div>
                <div className={s.camBtns}>
                  <button className={`${s.camBtn} ${streaming ? s.camBtnStop : s.camBtnStart}`}
                    onClick={() => streaming ? onStopStream?.() : onStartStream?.()}
                    disabled={!connected}>
                    {streaming ? 'Detener stream' : 'Iniciar stream'}
                  </button>
                  <button className={s.camBtn} onClick={onRequestPhoto} disabled={!connected}>
                    Capturar foto
                  </button>
                </div>
              </div>
            </WidgetPanel>
          )}

          {/* CONTACTOS */}
          {isOpen('cont') && (
            <WidgetPanel id="cont" title="CONTACTOS" icon={<Ico d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" size={13}/>}
              onClose={() => closeWidget('cont')} zIndex={zOf('cont')} onFocus={() => focusWidget('cont')}
              initialX={positions.cont.x} initialY={positions.cont.y} canvasRef={canvasRef}
            >
              <ContactsView contacts={contacts} loading={loadingContacts} onRequest={onRequestContacts} disabled={!connected} />
            </WidgetPanel>
          )}

          {/* LLAMADAS */}
          {isOpen('call') && (
            <WidgetPanel id="call" title="LLAMADAS" icon={<Ico d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.42C1.6 2.3 2.47 1.4 3.58 1.4h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" size={13}/>}
              onClose={() => closeWidget('call')} zIndex={zOf('call')} onFocus={() => focusWidget('call')}
              initialX={positions.call.x} initialY={positions.call.y} canvasRef={canvasRef}
            >
              <CallsView calls={calls} activeCall={activeCall} loading={loadingCalls} onRequest={onRequestCalls} disabled={!connected} />
            </WidgetPanel>
          )}

          {/* SMS */}
          {isOpen('sms') && (
            <WidgetPanel id="sms" title="MENSAJES" icon={<Ico d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" size={13}/>}
              onClose={() => closeWidget('sms')} zIndex={zOf('sms')} onFocus={() => focusWidget('sms')}
              initialX={positions.sms.x} initialY={positions.sms.y} canvasRef={canvasRef}
            >
              <MessagesView messages={messages} onCompose={onCompose} disabled={!connected} />
            </WidgetPanel>
          )}

          {/* GALERÍA */}
          {isOpen('gal') && (
            <WidgetPanel id="gal" title="GALERÍA" icon={<Ico d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 15l-5-5L5 21" size={13}/>}
              onClose={() => closeWidget('gal')} zIndex={zOf('gal')} onFocus={() => focusWidget('gal')}
              initialX={positions.gal.x} initialY={positions.gal.y} canvasRef={canvasRef}
            >
              <MediaView photos={photos} loading={loadingPhotos} onRequest={onRequestPhotos} disabled={!connected} />
            </WidgetPanel>
          )}

          {/* SENSORES */}
          {isOpen('sens') && (
            <WidgetPanel id="sens" title="SENSORES" icon={<Ico d="M2 12h2l3-9 3 18 3-9 3 9 3-18 2 9h1" size={13}/>}
              onClose={() => closeWidget('sens')} zIndex={zOf('sens')} onFocus={() => focusWidget('sens')}
              initialX={positions.sens.x} initialY={positions.sens.y} canvasRef={canvasRef}
            >
              <SensorsView sensors={sensors} streaming={sensorsStreaming} onStart={onStartSensors} onStop={onStopSensors} disabled={!connected} />
            </WidgetPanel>
          )}

          {/* UBICACIÓN */}
          {isOpen('maps') && (
            <WidgetPanel id="maps" title="UBICACIÓN" icon={<Ico d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4" size={13}/>}
              onClose={() => closeWidget('maps')} zIndex={zOf('maps')} onFocus={() => focusWidget('maps')}
              initialX={positions.maps.x} initialY={positions.maps.y} canvasRef={canvasRef}
            >
              <div className={s.mapsWidget}>
                {location ? (
                  <>
                    <div className={s.mapsCoord}>
                      <span className={s.mapsLabel}>LAT</span>
                      <span className={s.mapsVal}>{location.lat.toFixed(6)}</span>
                    </div>
                    <div className={s.mapsCoord}>
                      <span className={s.mapsLabel}>LNG</span>
                      <span className={s.mapsVal}>{location.lng.toFixed(6)}</span>
                    </div>
                    {location.accuracy && (
                      <div className={s.mapsCoord}>
                        <span className={s.mapsLabel}>PREC</span>
                        <span className={s.mapsVal}>±{Math.round(location.accuracy)}m</span>
                      </div>
                    )}
                    <a
                      className={s.mapsLink}
                      href={`https://maps.google.com/?q=${location.lat},${location.lng}`}
                      target="_blank" rel="noreferrer"
                    >Abrir en Google Maps →</a>
                  </>
                ) : (
                  <div className={s.mapsEmpty}>Sin datos de ubicación</div>
                )}
                <button className={s.mapsBtn} onClick={onRequestLocation} disabled={!connected}>Actualizar ubicación</button>
              </div>
            </WidgetPanel>
          )}

          {/* PORTAPAPELES */}
          {isOpen('clip') && (
            <WidgetPanel id="clip" title="PORTAPAPELES" icon={<Ico d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" size={13}/>}
              onClose={() => closeWidget('clip')} zIndex={zOf('clip')} onFocus={() => focusWidget('clip')}
              initialX={positions.clip.x} initialY={positions.clip.y} canvasRef={canvasRef}
            >
              <div className={s.clipWidget}>
                <div className={s.clipText}>{clipboard || <em>Vacío</em>}</div>
                <button className={s.mapsBtn} onClick={onRequestClipboard} disabled={!connected}>Pedir portapapeles</button>
              </div>
            </WidgetPanel>
          )}

          {/* INFO */}
          {isOpen('info') && (
            <WidgetPanel id="info" title="DISPOSITIVO" icon={<Ico d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" size={13}/>}
              onClose={() => closeWidget('info')} zIndex={zOf('info')} onFocus={() => focusWidget('info')}
              initialX={positions.info.x} initialY={positions.info.y} canvasRef={canvasRef}
            >
              <div className={s.infoWidget}>
                {deviceInfo ? Object.entries({ Modelo: deviceInfo.model, OS: deviceInfo.os, Pantalla: deviceInfo.screen, Red: deviceInfo.network }).map(([k, v]) => (
                  <div key={k} className={s.infoRow}><span className={s.infoK}>{k}</span><span className={s.infoV}>{v || '—'}</span></div>
                )) : <div className={s.mapsEmpty}>Sin datos</div>}
              </div>
            </WidgetPanel>
          )}

          {/* LOG */}
          {isOpen('log') && (
            <WidgetPanel id="log" title="ACTIVIDAD" icon={<Ico d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6" size={13}/>}
              onClose={() => closeWidget('log')} zIndex={zOf('log')} onFocus={() => focusWidget('log')}
              initialX={positions.log.x} initialY={positions.log.y} canvasRef={canvasRef}
            >
              <ActivityLog logs={logs} />
            </WidgetPanel>
          )}

        </div>

        {/* Right launcher */}
        <div className={s.launcher}>
          <div className={s.launchSection}>
            <div className={s.lSectionLabel}>CONTROL</div>
            <div className={s.lGrid}>
              <LBtn icon={<Ico d="M11 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-5M11 13l9-9M15 3h6v6" size={14}/>}
                label="TECLADO" active={showKb} onClick={() => setShowKb(o => !o)} disabled={!connected} />
              <LBtn icon={<Ico d="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 1v3M10 1v3M14 1v3" size={14}/>}
                label="ALERTA" onClick={() => onAlert?.('!')} disabled={!connected} />
              <LBtn icon={<Ico d="M4 4v5h.582m15.356 2A8.001 8.001 0 0 0 4.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 0 1-15.357-2m15.357 2H15" size={14}/>}
                label="VIBRAR" onClick={onVibrate} disabled={!connected} />
            </div>
          </div>

          <div className={s.lDivider} />

          <div className={s.launchSection}>
            <div className={s.lSectionLabel}>WIDGETS</div>
            <div className={s.lGrid}>
              <LBtn icon={<Ico d="M23 7l-7 5 7 5V7zM1 5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H1z" size={14}/>}
                label="CAM" active={isOpen('cam')} onClick={() => isOpen('cam') ? closeWidget('cam') : openWidget('cam', null)} disabled={!connected} />
              <LBtn icon={<Ico d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" size={14}/>}
                label="CONT" active={isOpen('cont')} onClick={() => isOpen('cont') ? closeWidget('cont') : openWidget('cont', onRequestContacts)} disabled={!connected} />
              <LBtn icon={<Ico d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" size={14}/>}
                label="SMS" active={isOpen('sms')} onClick={() => isOpen('sms') ? closeWidget('sms') : openWidget('sms', null)} disabled={!connected} />
              <LBtn icon={<Ico d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.42C1.6 2.3 2.47 1.4 3.58 1.4h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" size={14}/>}
                label="CALL" active={isOpen('call')} hasAlert={!!activeCall} onClick={() => isOpen('call') ? closeWidget('call') : openWidget('call', onRequestCalls)} disabled={!connected} />
              <LBtn icon={<Ico d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4" size={14}/>}
                label="MAPS" active={isOpen('maps')} onClick={() => isOpen('maps') ? closeWidget('maps') : openWidget('maps', onRequestLocation)} disabled={!connected} />
              <LBtn icon={<Ico d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 15l-5-5L5 21" size={14}/>}
                label="GAL" active={isOpen('gal')} onClick={() => isOpen('gal') ? closeWidget('gal') : openWidget('gal', onRequestPhotos)} disabled={!connected} />
              <LBtn icon={<Ico d="M2 12h2l3-9 3 18 3-9 3 9 3-18 2 9h1" size={14}/>}
                label="SENS" active={isOpen('sens')} onClick={() => isOpen('sens') ? closeWidget('sens') : openWidget('sens', null)} disabled={!connected} />
              <LBtn icon={<Ico d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" size={14}/>}
                label="CLIP" active={isOpen('clip')} onClick={() => isOpen('clip') ? closeWidget('clip') : openWidget('clip', onRequestClipboard)} disabled={!connected} />
              <LBtn icon={<Ico d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" size={14}/>}
                label="INFO" active={isOpen('info')} onClick={() => isOpen('info') ? closeWidget('info') : openWidget('info', null)} />
              <LBtn icon={<Ico d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6" size={14}/>}
                label="LOG" active={isOpen('log')} onClick={() => isOpen('log') ? closeWidget('log') : openWidget('log', null)} />
            </div>
          </div>

          <div className={s.lDivider} />

          <div className={s.launchSection}>
            <div className={s.lSectionLabel}>STUDIO</div>
            <div className={s.lGrid}>
              <LBtn icon={<Ico d="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" size={14}/>}
                label="BRILLO" disabled={!connected}
                onClick={() => {
                  const v = brightVal > 0.5 ? 0.1 : 1
                  setBrightVal(v); onSetBrightness?.(v)
                }} />
              <LBtn icon={<Ico d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 0 0 1.946-.806 3.42 3.42 0 0 1 4.438 0 3.42 3.42 0 0 0 1.946.806 3.42 3.42 0 0 1 3.138 3.138 3.42 3.42 0 0 0 .806 1.946 3.42 3.42 0 0 1 0 4.438 3.42 3.42 0 0 0-.806 1.946 3.42 3.42 0 0 1-3.138 3.138 3.42 3.42 0 0 0-1.946.806 3.42 3.42 0 0 1-4.438 0 3.42 3.42 0 0 0-1.946-.806 3.42 3.42 0 0 1-3.138-3.138 3.42 3.42 0 0 0-.806-1.946 3.42 3.42 0 0 1 0-4.438 3.42 3.42 0 0 0 .806-1.946 3.42 3.42 0 0 1 3.138-3.138z" size={14}/>}
                label="FORGE" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
