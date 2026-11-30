import { useState, useEffect, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'
import Sidebar from './components/Sidebar.jsx'
import TopBar from './components/TopBar.jsx'
import HeroStats from './components/HeroStats.jsx'
import MapCard from './components/MapCard.jsx'
import PhotoCard from './components/PhotoCard.jsx'
import DeviceInfo from './components/DeviceInfo.jsx'
import Controls from './components/Controls.jsx'
import ActivityLog from './components/ActivityLog.jsx'
import IpaBuilder from './components/IpaBuilder.jsx'
import DeviceView from './components/DeviceView.jsx'
import ContactsView from './components/ContactsView.jsx'
import SensorsView from './components/SensorsView.jsx'
import MediaView from './components/MediaView.jsx'
import s from './App.module.css'

const BACKEND = import.meta.env.PROD ? '' : 'http://localhost:3000'

export default function App() {
  const [view, setView] = useState('dashboard')
  const [connected, setConnected] = useState(false)
  const [deviceInfo, setDeviceInfo] = useState(null)
  const [battery, setBattery] = useState(null)
  const [location, setLocation] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [currentFrame, setCurrentFrame] = useState(null)
  const [streaming, setStreaming] = useState(false)
  const [contacts, setContacts] = useState(null)
  const [photos, setPhotos] = useState(null)
  const [sensors, setSensors] = useState(null)
  const [sensorsStreaming, setSensorsStreaming] = useState(false)
  const [loadingContacts, setLoadingContacts] = useState(false)
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const [clipboard, setClipboard] = useState(null)
  const [logs, setLogs] = useState([])
  const socketRef = useRef(null)

  const addLog = useCallback((msg, type = 'sys') => {
    setLogs(prev => [...prev.slice(-80), { msg, type, t: new Date().toLocaleTimeString() }])
  }, [])

  useEffect(() => {
    const socket = io(BACKEND, { query: { type: 'panel' }, transports: ['polling'] })
    socketRef.current = socket

    socket.on('connect', () => addLog('Panel conectado', 'sys'))
    socket.on('disconnect', () => addLog('Panel desconectado', 'warn'))

    socket.on('mobile:status', ({ connected: c }) => {
      setConnected(c)
      if (!c) { setSensors(null); setSensorsStreaming(false); setCurrentFrame(null); setStreaming(false) }
      addLog(c ? 'iPhone conectado' : 'iPhone desconectado', c ? 'ok' : 'warn')
    })

    socket.on('state:sync', state => {
      setConnected(state.mobileConnected)
    })

    socket.on('mobile:info', data => { setDeviceInfo(data); addLog('Info del dispositivo recibida', 'info') })
    socket.on('mobile:battery', data => { setBattery(data); addLog(`Batería: ${data.level}%${data.charging ? ' ⚡' : ''}`, 'info') })
    socket.on('mobile:location', data => { setLocation(data); addLog(`Ubicación: ${data.lat.toFixed(5)}, ${data.lng.toFixed(5)}`, 'ok') })
    socket.on('mobile:photo', data => {
      setPhoto({ src: data.src, time: new Date().toLocaleTimeString() })
      addLog('Foto recibida', 'ok')
    })
    socket.on('mobile:frame', data => setCurrentFrame(data.src))
    socket.on('mobile:contacts', data => {
      setContacts(data)
      setLoadingContacts(false)
      addLog(`${data.length} contactos recibidos`, 'ok')
    })
    socket.on('mobile:photos', data => {
      setPhotos(data)
      setLoadingPhotos(false)
      addLog(`${data.length} fotos recibidas`, 'ok')
    })
    socket.on('mobile:sensors', data => setSensors(data))
    socket.on('mobile:clipboard', data => { setClipboard(data.text); addLog(`📋 Portapapeles: "${data.text?.slice(0,40)}"`, 'ok') })

    return () => socket.disconnect()
  }, [addLog])

  const emit = (event, data) => socketRef.current?.emit(event, data)

  const startStream = () => { setStreaming(true); emit('panel:startStream'); addLog('Stream iniciado', 'ok') }
  const stopStream = () => { setStreaming(false); setCurrentFrame(null); emit('panel:stopStream'); addLog('Stream detenido', 'warn') }

  const requestContacts = () => { setLoadingContacts(true); emit('panel:requestContacts'); addLog('Solicitando contactos...', 'sys') }
  const requestPhotos = () => { setLoadingPhotos(true); emit('panel:requestPhotos'); addLog('Solicitando fotos...', 'sys') }
  const startSensors = () => { setSensorsStreaming(true); emit('panel:startSensors'); addLog('Sensores activos', 'ok') }
  const stopSensors = () => { setSensorsStreaming(false); setSensors(null); emit('panel:stopSensors'); addLog('Sensores detenidos', 'warn') }
  const requestClipboard = () => { emit('panel:requestClipboard'); addLog('Pidiendo portapapeles...', 'sys') }
  const setBrightness = (level) => { emit('panel:setBrightness', { level }); addLog(`Brillo → ${Math.round(level*100)}%`, 'ok') }
  const sendTap = (x, y) => { emit('panel:tap', { x, y }); addLog(`Tap enviado (${Math.round(x*100)}%, ${Math.round(y*100)}%)`, 'ok') }

  const PageHeader = ({ icon, title, desc }) => (
    <div className={s.pageHeader}>
      <div className={s.pageHeaderIcon}>{icon}</div>
      <div>
        <h1 className={s.pageTitle}>{title}</h1>
        <p className={s.pageDesc}>{desc}</p>
      </div>
    </div>
  )

  return (
    <div className={s.app}>
      <Sidebar view={view} setView={setView} connected={connected} />
      <div className={s.contentArea}>
        <TopBar view={view} connected={connected} deviceInfo={deviceInfo} />
        <main className={s.main}>

          {/* ── Dashboard ─────────────────────────── */}
          {view === 'dashboard' && (
            <div className={s.dashView}>
              <HeroStats deviceInfo={deviceInfo} battery={battery} />
              <div className={s.grid}>
                <div className={s.colSpan2}>
                  <MapCard location={location} onRequest={() => { emit('panel:requestLocation'); addLog('Pidiendo ubicación...', 'sys') }} disabled={!connected} />
                </div>
                <div className={s.colStack}>
                  <Controls
                    disabled={!connected}
                    onAlert={msg => { emit('panel:alert', { message: msg }); addLog(`"${msg}" enviado`, 'ok') }}
                    onVibrate={() => { emit('panel:vibrate'); addLog('Vibración enviada', 'ok') }}
                    onPhoto={() => { emit('panel:requestPhoto'); addLog('Pidiendo foto...', 'sys') }}
                    onLocation={() => { emit('panel:requestLocation'); addLog('Pidiendo ubicación...', 'sys') }}
                  />
                  <DeviceInfo info={deviceInfo} />
                </div>
                <PhotoCard photo={photo} />
                <div className={s.colSpan2}><ActivityLog logs={logs} /></div>
              </div>
            </div>
          )}

          {/* ── Dispositivo / Cámara ──────────────── */}
          {view === 'device' && (
            <div className={s.pageWrap}>
              <PageHeader
                icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/></svg>}
                title="Vista de dispositivo"
                desc="Stream de cámara en vivo desde tu iPhone"
              />
              <DeviceView connected={connected} currentFrame={currentFrame} streaming={streaming} onStartStream={startStream} onStopStream={stopStream} deviceInfo={deviceInfo} battery={battery} onTap={sendTap} onSetBrightness={setBrightness} clipboard={clipboard} onRequestClipboard={requestClipboard} />
            </div>
          )}

          {/* ── Contactos ─────────────────────────── */}
          {view === 'contacts' && (
            <div className={s.pageWrap}>
              <PageHeader
                icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>}
                title="Contactos del iPhone"
                desc="Lee la agenda completa del dispositivo conectado"
              />
              <div className="card">
                <ContactsView contacts={contacts} onRequest={requestContacts} loading={loadingContacts} disabled={!connected} />
              </div>
            </div>
          )}

          {/* ── Sensores ──────────────────────────── */}
          {view === 'sensors' && (
            <div className={s.pageWrap}>
              <PageHeader
                icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h2l3-9 3 18 3-9 3 9 3-18 2 9h1"/></svg>}
                title="Sensores en tiempo real"
                desc="Acelerómetro y giroscopio del iPhone a 5Hz"
              />
              <div className="card">
                <SensorsView sensors={sensors} streaming={sensorsStreaming} onStart={startSensors} onStop={stopSensors} disabled={!connected} />
              </div>
            </div>
          )}

          {/* ── Galería ───────────────────────────── */}
          {view === 'media' && (
            <div className={s.pageWrap}>
              <PageHeader
                icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>}
                title="Galería de fotos"
                desc="Fotos recientes del carrete de tu iPhone"
              />
              <div className="card">
                <MediaView photos={photos} onRequest={requestPhotos} loading={loadingPhotos} disabled={!connected} />
              </div>
            </div>
          )}

          {/* ── IPA Builder ───────────────────────── */}
          {view === 'ipa' && (
            <div className={s.ipaView}>
              <PageHeader
                icon={<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>}
                title="IPA Builder"
                desc="Compila tu app Expo y descarga el .ipa para instalar con AltStore"
              />
              <IpaBuilder />
            </div>
          )}

        </main>
      </div>
    </div>
  )
}
