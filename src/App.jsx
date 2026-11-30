import { useState, useEffect, useRef, useCallback } from 'react'
import { io } from 'socket.io-client'
import Sidebar from './components/Sidebar.jsx'
import TopBar from './components/TopBar.jsx'
import ActivityLog from './components/ActivityLog.jsx'
import IpaBuilder from './components/IpaBuilder.jsx'
import DeviceList from './components/DeviceList.jsx'
import DeviceView from './components/DeviceView.jsx'
import s from './App.module.css'

const BACKEND = import.meta.env.PROD ? '' : 'http://localhost:3000'

export default function App() {
  const [view, setView] = useState('dashboard')
  const [connected, setConnected] = useState(false)
  const [mobileIp, setMobileIp] = useState(null)
  const [deviceInfo, setDeviceInfo] = useState(null)
  const [battery, setBattery] = useState(null)
  const [location, setLocation] = useState(null)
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

    socket.on('mobile:status', ({ connected: c, ip }) => {
      setConnected(c)
      if (ip) setMobileIp(ip)
      if (!c) { setSensors(null); setSensorsStreaming(false); setCurrentFrame(null); setStreaming(false); setMobileIp(null) }
      addLog(c ? 'iPhone conectado' : 'iPhone desconectado', c ? 'ok' : 'warn')
    })

    socket.on('state:sync', state => {
      setConnected(state.mobileConnected)
      if (state.mobileIp) setMobileIp(state.mobileIp)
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
    socket.on('mobile:clipboard', data => { setClipboard(data.text); addLog(`Portapapeles: "${data.text?.slice(0,40)}"`, 'ok') })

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
        <main className={`${s.main} ${view === 'device' ? s.mainFull : ''}`}>

          {/* ── Dashboard ─────────────────────────── */}
          {view === 'dashboard' && (
            <div className={s.dashView}>
              <DeviceList
                connected={connected}
                deviceInfo={deviceInfo}
                battery={battery}
                location={location}
                mobileIp={mobileIp}
                onSelect={() => setView('device')}
              />
              <div className={s.logWrap}>
                <ActivityLog logs={logs} />
              </div>
            </div>
          )}

          {/* ── Dispositivo / Cámara ──────────────── */}
          {view === 'device' && (
            <DeviceView
              connected={connected}
              currentFrame={currentFrame}
              streaming={streaming}
              onStartStream={startStream}
              onStopStream={stopStream}
              deviceInfo={deviceInfo}
              battery={battery}
              location={location}
              onTap={sendTap}
              onSetBrightness={setBrightness}
              clipboard={clipboard}
              onRequestClipboard={requestClipboard}
              onRequestLocation={() => { emit('panel:requestLocation'); addLog('Pidiendo ubicación...', 'sys') }}
              onAlert={msg => { emit('panel:alert', { message: msg }); addLog(`"${msg}" enviado`, 'ok') }}
              onVibrate={() => { emit('panel:vibrate'); addLog('Vibración enviada', 'ok') }}
              onRequestPhoto={() => { emit('panel:requestPhoto'); addLog('Pidiendo foto...', 'sys') }}
              contacts={contacts}
              loadingContacts={loadingContacts}
              onRequestContacts={requestContacts}
              photos={photos}
              loadingPhotos={loadingPhotos}
              onRequestPhotos={requestPhotos}
              sensors={sensors}
              sensorsStreaming={sensorsStreaming}
              onStartSensors={startSensors}
              onStopSensors={stopSensors}
              onBack={() => setView('dashboard')}
            />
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
