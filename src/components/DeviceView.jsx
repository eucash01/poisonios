import { useRef, useState } from 'react'
import s from './DeviceView.module.css'
import ContactsView from './ContactsView.jsx'
import SensorsView from './SensorsView.jsx'
import MediaView from './MediaView.jsx'

/* ── SVG icon ────────────────────────────────── */
function Ico({ path, path2, size = 16, fill = false }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"
      fill={fill ? 'currentColor' : 'none'}
      stroke={fill ? 'none' : 'currentColor'}
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
      {path2 && <path d={path2} />}
    </svg>
  )
}

/* ── Widget button ───────────────────────────── */
function WBtn({ icon, label, onClick, active, disabled }) {
  return (
    <button
      className={`${s.wBtn} ${active ? s.wBtnActive : ''}`}
      onClick={onClick} disabled={disabled} title={label}>
      <span className={s.wBtnIcon}>{icon}</span>
      <span className={s.wBtnLabel}>{label}</span>
    </button>
  )
}

/* ── Apple logo ──────────────────────────────── */
const AppleLogo = ({ size = 20 }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" width={size} height={size}>
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
  </svg>
)

export default function DeviceView({
  connected, currentFrame, streaming, onStartStream, onStopStream,
  deviceInfo, battery, location,
  onTap, onSetBrightness, clipboard, onRequestClipboard,
  onRequestLocation, onAlert, onVibrate, onRequestPhoto,
  // contacts
  contacts, loadingContacts, onRequestContacts,
  // photos / media
  photos, loadingPhotos, onRequestPhotos,
  // sensors
  sensors, sensorsStreaming, onStartSensors, onStopSensors,
  onBack
}) {
  const imgRef = useRef(null)
  const [panelOpen, setPanelOpen] = useState(true)
  const [brightVal, setBrightVal] = useState(0.8)
  const [activeWidget, setActiveWidget] = useState(null) // null | 'contacts' | 'gallery' | 'sensors'

  const handleStreamClick = (e) => {
    if (!streaming || !onTap || !imgRef.current) return
    const rect = imgRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    onTap(Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y)))
  }

  const handleBright = (v) => {
    setBrightVal(v)
    onSetBrightness?.(v)
  }

  const openWidget = (name, action) => {
    setActiveWidget(name)
    action?.()
  }

  const closeWidget = () => setActiveWidget(null)

  /* ── Widget panel content based on active widget ── */
  const renderCenter = () => {
    if (activeWidget === 'contacts') {
      return (
        <div className={s.widgetCanvas}>
          <div className={s.widgetCanvasBar}>
            <button className={s.closeWidgetBtn} onClick={closeWidget}>
              <Ico path="M15 18l-6-6 6-6" size={13} /> Volver
            </button>
            <span className={s.widgetCanvasTitle}>CONTACTOS</span>
          </div>
          <div className={s.widgetCanvasBody}>
            <ContactsView contacts={contacts} onRequest={onRequestContacts} loading={loadingContacts} disabled={!connected} />
          </div>
        </div>
      )
    }

    if (activeWidget === 'gallery') {
      return (
        <div className={s.widgetCanvas}>
          <div className={s.widgetCanvasBar}>
            <button className={s.closeWidgetBtn} onClick={closeWidget}>
              <Ico path="M15 18l-6-6 6-6" size={13} /> Volver
            </button>
            <span className={s.widgetCanvasTitle}>GALERÍA</span>
          </div>
          <div className={s.widgetCanvasBody}>
            <MediaView photos={photos} onRequest={onRequestPhotos} loading={loadingPhotos} disabled={!connected} />
          </div>
        </div>
      )
    }

    if (activeWidget === 'sensors') {
      return (
        <div className={s.widgetCanvas}>
          <div className={s.widgetCanvasBar}>
            <button className={s.closeWidgetBtn} onClick={closeWidget}>
              <Ico path="M15 18l-6-6 6-6" size={13} /> Volver
            </button>
            <span className={s.widgetCanvasTitle}>SENSORES</span>
          </div>
          <div className={s.widgetCanvasBody}>
            <SensorsView sensors={sensors} streaming={sensorsStreaming} onStart={onStartSensors} onStop={onStopSensors} disabled={!connected} />
          </div>
        </div>
      )
    }

    /* Default: phone frame */
    return (
      <div className={s.phoneCentered}>
        <div className={s.phone}>
          <div className={s.notch} />
          <div className={s.screen}>
            {streaming && currentFrame ? (
              <img ref={imgRef} src={currentFrame}
                className={`${s.streamImg} ${s.streamClickable}`}
                alt="" onClick={handleStreamClick} />
            ) : (
              <div className={s.noStream}>
                <Ico path="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"
                  path2="M12 13m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0" size={28} />
                <div className={s.noStreamText}>SIN STREAM ACTIVO</div>
                <div className={s.noStreamSub}>Activa la cámara desde el panel lateral</div>
              </div>
            )}
          </div>
          <div className={s.homeBar} />
        </div>
        {streaming && <div className={s.tapHint}>Click en la pantalla · tap al iPhone</div>}
        {streaming && (
          <div className={s.liveChip}>
            <span className={s.liveDot} />EN VIVO
          </div>
        )}
      </div>
    )
  }

  return (
    <div className={s.root}>

      {/* ── Top bar ─────────────────────────── */}
      <div className={s.topBar}>
        <button className={s.backBtn} onClick={onBack}>
          <Ico path="M15 18l-6-6 6-6" size={14} />
          Dispositivos
        </button>
        <div className={s.deviceMeta}>
          <AppleLogo size={16} />
          <span className={s.deviceMetaName}>{deviceInfo?.model || 'iPhone'}</span>
          <span className={s.deviceMetaSep}>·</span>
          <span className={s.deviceMetaSub}>{deviceInfo?.os || '—'}</span>
        </div>
        <div className={`${s.controlPill} ${connected ? s.pillGreen : s.pillGrey}`}>
          <span className={s.pillDot} />
          CONTROL
          <div className={s.pillToggle} />
        </div>
      </div>

      {/* ── Main area ───────────────────────── */}
      <div className={s.main}>

        {/* Center canvas (phone or widget view) */}
        {renderCenter()}

        {/* Panel toggle tab */}
        <button className={s.panelTab} onClick={() => setPanelOpen(o => !o)}>
          <Ico path={panelOpen ? 'M9 18l6-6-6-6' : 'M15 18l-6-6 6-6'} size={13} />
        </button>

        {/* Right collapsible panel */}
        <div className={`${s.rightPanel} ${panelOpen ? s.panelOpen : s.panelClosed}`}>
          <div className={s.panelInner}>

            {/* CONTROL */}
            <div className={s.panelSection}>
              <div className={s.panelSectionLabel}>CONTROL</div>
              <div className={s.wGrid1}>
                <WBtn
                  icon={<Ico path={streaming
                    ? 'M6 18L18 6M6 6l12 12'
                    : 'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z'}
                    path2={streaming ? undefined : 'M12 13m-4 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0'} size={18} />}
                  label={streaming ? 'STOP' : 'CAM'}
                  onClick={() => { closeWidget(); streaming ? onStopStream?.() : onStartStream?.() }}
                  active={streaming} disabled={!connected}
                />
              </div>
            </div>

            {/* WIDGETS */}
            <div className={s.panelSection}>
              <div className={s.panelSectionLabel}>WIDGETS</div>
              <div className={s.wGrid}>
                <WBtn icon={<Ico path="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" path2="M12 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4" size={18}/>}
                  label="MAPS" onClick={onRequestLocation} disabled={!connected} />

                <WBtn icon={<Ico path="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" path2="M9 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" size={18}/>}
                  label="CONT" active={activeWidget === 'contacts'}
                  onClick={() => openWidget('contacts', onRequestContacts)} disabled={!connected} />

                <WBtn icon={<Ico path="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" path2="M4 22v-7" size={18}/>}
                  label="GPS" onClick={onRequestLocation} disabled={!connected} />

                <WBtn icon={<Ico path="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z" size={18}/>}
                  label="CLIP" onClick={onRequestClipboard} disabled={!connected} />

                <WBtn icon={<Ico path="M23 7l-7 5 7 5V7z" path2="M1 5h15a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H1z" size={18}/>}
                  label="FOTO" onClick={onRequestPhoto} disabled={!connected} />

                <WBtn icon={<Ico path="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3M21 15l-5-5L5 21" size={18}/>}
                  label="GAL" active={activeWidget === 'gallery'}
                  onClick={() => openWidget('gallery', onRequestPhotos)} disabled={!connected} />

                <WBtn icon={<Ico path="M22 12h-4l-3 9L9 3l-3 9H2" size={18}/>}
                  label="SENS" active={activeWidget === 'sensors'}
                  onClick={() => openWidget('sensors', null)} disabled={!connected} />

                <WBtn icon={<Ico path="M18 8h1a4 4 0 0 1 0 8h-1M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8zM6 1v3M10 1v3M14 1v3" size={18}/>}
                  label="ALRT" onClick={() => onAlert?.('!')} disabled={!connected} />

                <WBtn icon={<Ico path="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3M8 22h8" size={18}/>}
                  label="MIC" disabled />

                <WBtn icon={<Ico path="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.42C1.6 2.3 2.47 1.4 3.58 1.4h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 9a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" size={18}/>}
                  label="CALL" disabled />

                <WBtn icon={<Ico path="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" size={18}/>}
                  label="SMS" disabled />

                <WBtn icon={<Ico path="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM13 2v7h7" size={18}/>}
                  label="FILE" disabled />
              </div>
            </div>

            {/* BRILLO */}
            {connected && (
              <div className={s.panelSection}>
                <div className={s.panelSectionLabel}>BRILLO</div>
                <div className={s.brightRow}>
                  <Ico path="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" size={12} />
                  <input type="range" min="0" max="1" step="0.05" value={brightVal}
                    className={s.slider}
                    onChange={e => handleBright(parseFloat(e.target.value))} />
                  <Ico path="M12 2v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
                    path2="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" size={12} />
                </div>
              </div>
            )}

            {/* STUDIO */}
            <div className={s.panelSection}>
              <div className={s.panelSectionLabel}>STUDIO</div>
              <div className={s.wGrid1}>
                <WBtn icon={<Ico path="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" size={18}/>}
                  label="FORGE" onClick={() => {}} />
                <WBtn icon={<Ico path="M4 4v5h.582m15.356 2A8.001 8.001 0 0 0 4.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 0 1-15.357-2m15.357 2H15" size={18}/>}
                  label="SYNC" onClick={onVibrate} disabled={!connected} />
              </div>
            </div>

            {/* Clipboard */}
            {connected && clipboard != null && (
              <div className={s.panelSection}>
                <div className={s.panelSectionLabel}>PORTAPAPELES</div>
                <div className={s.clipBox}>{clipboard || <em>Vacío</em>}</div>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}
