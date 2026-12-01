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
  const [view, setView]                       = useState('dashboard')
  const [connected, setConnected]             = useState(false)
  const [mobileIp, setMobileIp]               = useState(null)
  const [deviceInfo, setDeviceInfo]           = useState(null)
  const [battery, setBattery]                 = useState(null)
  const [location, setLocation]               = useState(null)
  const [currentFrame, setCurrentFrame]       = useState(null)
  const [streaming, setStreaming]             = useState(false)
  const [contacts, setContacts]               = useState(null)
  const [photos, setPhotos]                   = useState(null)
  const [sensors, setSensors]                 = useState(null)
  const [sensorsStreaming, setSensorsStreaming] = useState(false)
  const [loadingContacts, setLoadingContacts] = useState(false)
  const [loadingPhotos, setLoadingPhotos]     = useState(false)
  const [clipboard, setClipboard]             = useState(null)
  const [calls, setCalls]                     = useState(null)
  const [loadingCalls, setLoadingCalls]       = useState(false)
  const [activeCall, setActiveCall]           = useState(null)
  const [messages, setMessages]               = useState([])
  const [logs, setLogs]                       = useState([])
  const socketRef = useRef(null)

  const addLog = useCallback((msg, type = 'sys') => {
    setLogs(prev => [...prev.slice(-80), { msg, type, t: new Date().toLocaleTimeString() }])
  }, [])

  useEffect(() => {
    const socket = io(BACKEND, { query: { type: 'panel' }, transports: ['polling'] })
    socketRef.current = socket

    socket.on('connect',    () => addLog('Panel conectado', 'sys'))
    socket.on('disconnect', () => addLog('Panel desconectado', 'warn'))

    socket.on('mobile:status', ({ connected: c, ip }) => {
      setConnected(c)
      if (ip) setMobileIp(ip)
      if (!c) {
        setSensors(null); setSensorsStreaming(false)
        setCurrentFrame(null); setStreaming(false)
        setMobileIp(null); setActiveCall(null)
      }
      addLog(c ? 'iPhone conectado' : 'iPhone desconectado', c ? 'ok' : 'warn')
    })

    socket.on('state:sync', state => {
      setConnected(state.mobileConnected)
      if (state.mobileIp) setMobileIp(state.mobileIp)
    })

    socket.on('mobile:info',      d => { setDeviceInfo(d); addLog('Info del dispositivo recibida', 'info') })
    socket.on('mobile:battery',   d => { setBattery(d); addLog(`Batería: ${d.level}%${d.charging ? ' ⚡' : ''}`, 'info') })
    socket.on('mobile:location',  d => { setLocation(d); addLog(`Ubicación: ${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}`, 'ok') })
    socket.on('mobile:frame',     d => setCurrentFrame(d.src))
    socket.on('mobile:sensors',   d => setSensors(d))
    socket.on('mobile:clipboard', d => { setClipboard(d.text); addLog(`Portapapeles: "${d.text?.slice(0,40)}"`, 'ok') })

    socket.on('mobile:contacts', d => { setContacts(d); setLoadingContacts(false); addLog(`${d.length} contactos`, 'ok') })
    socket.on('mobile:photos',   d => { setPhotos(d);   setLoadingPhotos(false);   addLog(`${d.length} fotos`, 'ok') })
    socket.on('mobile:calls',    d => { setCalls(d);    setLoadingCalls(false);    addLog(`${d.length} llamadas`, 'ok') })
    socket.on('mobile:callstate', d => {
      setActiveCall(d.state === 'idle' ? null : d)
      addLog(d.state !== 'idle' ? `Llamada ${d.state}: ${d.number || '—'}` : 'Llamada finalizada', 'ok')
    })
    socket.on('mobile:messages', d => { setMessages(d); addLog(`${d.length} mensajes`, 'ok') })
    socket.on('mobile:smsSent',  d => addLog(`SMS enviado a ${d.to}`, 'ok'))

    return () => socket.disconnect()
  }, [addLog])

  const emit = (event, data) => socketRef.current?.emit(event, data)

  const startStream      = ()        => { setStreaming(true);  emit('panel:startStream');   addLog('Stream iniciado', 'ok') }
  const stopStream       = ()        => { setStreaming(false); setCurrentFrame(null); emit('panel:stopStream'); addLog('Stream detenido', 'warn') }
  const requestContacts  = ()        => { setLoadingContacts(true); emit('panel:requestContacts'); addLog('Solicitando contactos...', 'sys') }
  const requestPhotos    = ()        => { setLoadingPhotos(true);   emit('panel:requestPhotos');   addLog('Solicitando fotos...', 'sys') }
  const startSensors     = ()        => { setSensorsStreaming(true);  emit('panel:startSensors');  addLog('Sensores activos', 'ok') }
  const stopSensors      = ()        => { setSensorsStreaming(false); setSensors(null); emit('panel:stopSensors'); addLog('Sensores detenidos', 'warn') }
  const requestClipboard = ()        => { emit('panel:requestClipboard'); addLog('Pidiendo portapapeles...', 'sys') }
  const setBrightness    = (level)   => { emit('panel:setBrightness', { level }); addLog(`Brillo → ${Math.round(level*100)}%`, 'ok') }
  const sendTap          = (x, y)    => { emit('panel:tap',    { x, y }) }
  const sendSwipe        = (data)    => { emit('panel:swipe',  data) }
  const sendKeyboard     = (text)    => { emit('panel:keyboard', { text }); addLog(`Texto: "${text.slice(0,20)}"`, 'ok') }
  const requestCalls     = ()        => { setLoadingCalls(true); emit('panel:requestCalls'); addLog('Solicitando historial...', 'sys') }
  const composeSMS       = (payload) => {
    emit('panel:composeSMS', payload)
    setMessages(prev => [...prev, { ...payload, outgoing: true, date: Date.now() }])
    addLog(`SMS → ${payload.to}`, 'sys')
  }
  const requestLocation  = ()        => { emit('panel:requestLocation'); addLog('Pidiendo ubicación...', 'sys') }
  const sendAlert        = (msg)     => { emit('panel:alert', { message: msg }); addLog(`Alerta: "${msg}"`, 'ok') }
  const sendVibrate      = ()        => { emit('panel:vibrate'); addLog('Vibración enviada', 'ok') }
  const requestPhoto     = ()        => { emit('panel:requestPhoto'); addLog('Pidiendo foto...', 'sys') }

  return (
    <div className={s.app}>
      <Sidebar view={view} setView={setView} connected={connected} />
      <div className={s.contentArea}>
        <TopBar view={view} connected={connected} deviceInfo={deviceInfo} />
        <main className={`${s.main} ${view === 'device' ? s.mainFull : ''}`}>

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
              onSwipe={sendSwipe}
              onKeyboard={sendKeyboard}
              onSetBrightness={setBrightness}
              clipboard={clipboard}
              onRequestClipboard={requestClipboard}
              onRequestLocation={requestLocation}
              onAlert={sendAlert}
              onVibrate={sendVibrate}
              onRequestPhoto={requestPhoto}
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
              calls={calls}
              loadingCalls={loadingCalls}
              onRequestCalls={requestCalls}
              activeCall={activeCall}
              messages={messages}
              onCompose={composeSMS}
              logs={logs}
              onBack={() => setView('dashboard')}
            />
          )}

          {view === 'ipa' && (
            <div className={s.ipaView}>
              <div className={s.pageHeader}>
                <div className={s.pageHeaderIcon}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                </div>
                <div>
                  <h1 className={s.pageTitle}>IPA Builder</h1>
                  <p className={s.pageDesc}>Compila tu app Expo y descarga el .ipa para instalar con AltStore</p>
                </div>
              </div>
              <IpaBuilder />
            </div>
          )}

        </main>
      </div>
    </div>
  )
}
