import { useState, useEffect, useRef, useCallback } from 'react'
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Vibration, ActivityIndicator,
  StatusBar, SafeAreaView, Platform
} from 'react-native'
import { io } from 'socket.io-client'
import * as Battery from 'expo-battery'
import * as Location from 'expo-location'
import * as Network from 'expo-network'
import * as Device from 'expo-device'
import * as Contacts from 'expo-contacts'
import * as MediaLibrary from 'expo-media-library'
import * as ImageManipulator from 'expo-image-manipulator'
import * as Clipboard from 'expo-clipboard'
import * as Brightness from 'expo-brightness'
import { Accelerometer, Gyroscope } from 'expo-sensors'
import { CameraView, useCameraPermissions } from 'expo-camera'

const C = {
  bg: '#07070f', surface: '#0d0d1a', card: '#111121', border: '#1c1c30',
  purple: '#7c3aed', purpleL: '#a78bfa',
  green: '#22c55e', greenDim: 'rgba(34,197,94,0.12)',
  red: '#ef4444', amber: '#f59e0b',
  text: '#e2e2f2', muted: '#64648a', soft: '#9898b8',
}

// ─── Connect Screen ───────────────────────────────────────────────────────────
function ConnectScreen({ onConnect }) {
  const [ip, setIp] = useState('')
  const [port, setPort] = useState('4500')
  const [loading, setLoading] = useState(false)
  const tryConnect = () => {
    if (!ip.trim()) { Alert.alert('Falta la IP', 'Ingresa la IP de tu servidor'); return }
    setLoading(true)
    onConnect(`http://${ip.trim()}:${port.trim()}`)
  }
  return (
    <SafeAreaView style={[s.flex, { backgroundColor: C.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />
      <View style={s.connectWrap}>
        <Text style={s.connectIcon}>☠</Text>
        <Text style={s.connectTitle}>Poisonios</Text>
        <Text style={s.connectSub}>Panel de control remoto</Text>
        <View style={s.connectCard}>
          <Text style={s.inputLabel}>IP del servidor</Text>
          <TextInput style={s.input} value={ip} onChangeText={setIp} placeholder="192.168.1.x" placeholderTextColor={C.muted} keyboardType="decimal-pad" autoCapitalize="none" />
          <Text style={[s.inputLabel, { marginTop: 12 }]}>Puerto</Text>
          <TextInput style={s.input} value={port} onChangeText={setPort} placeholder="4500" placeholderTextColor={C.muted} keyboardType="numeric" />
          <TouchableOpacity style={s.connectBtn} onPress={tryConnect} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.connectBtnText}>Conectar →</Text>}
          </TouchableOpacity>
        </View>
        <Text style={s.connectHint}>Asegúrate de estar en la misma red WiFi</Text>
      </View>
    </SafeAreaView>
  )
}

// ─── Dashboard ────────────────────────────────────────────────────────────────
function DashboardScreen({ serverUrl, onDisconnect }) {
  const [socketStatus, setSocketStatus] = useState('connecting')
  const [battery, setBattery] = useState(null)
  const [location, setLocation] = useState(null)
  const [network, setNetwork] = useState(null)
  const [alertMsg, setAlertMsg] = useState(null)
  const [cameraOn, setCameraOn] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [contactsCount, setContactsCount] = useState(null)
  const [photosCount, setPhotosCount] = useState(null)
  const [sensorsActive, setSensorsActive] = useState(false)
  const [loadingContacts, setLoadingContacts] = useState(false)
  const [loadingPhotos, setLoadingPhotos] = useState(false)
  const [tapIndicator, setTapIndicator] = useState(null)
  const [swipeIndicator, setSwipeIndicator] = useState(null)
  const [keyboardOverlay, setKeyboardOverlay] = useState(null)
  const [micActive, setMicActive] = useState(false)

  const [cameraPermission, requestCamera] = useCameraPermissions()
  const socketRef = useRef(null)
  const cameraRef = useRef(null)
  const streamIntervalRef = useRef(null)
  const cameraOnRef = useRef(false)
  const sensorSubsRef = useRef(null)
  const locationSubRef = useRef(null)
  const batterySubRef = useRef(null)
  const tapTimerRef = useRef(null)
  const swipeTimerRef = useRef(null)
  const kbTimerRef = useRef(null)

  useEffect(() => { cameraOnRef.current = cameraOn }, [cameraOn])

  const sendBattery = useCallback(async () => {
    const level = await Battery.getBatteryLevelAsync()
    const charging = await Battery.getBatteryStateAsync()
    const data = { level: Math.round(level * 100), charging: charging === Battery.BatteryState.CHARGING || charging === Battery.BatteryState.FULL }
    setBattery(data)
    socketRef.current?.emit('mobile:battery', data)
  }, [])

  const sendLocation = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== 'granted') return
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
    const data = { lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy }
    setLocation(data)
    socketRef.current?.emit('mobile:location', data)
  }, [])

  const sendDeviceInfo = useCallback(async () => {
    const net = await Network.getNetworkStateAsync()
    setNetwork(net)
    socketRef.current?.emit('mobile:info', {
      model: Device.modelName || 'iPhone',
      os: `iOS ${Device.osVersion}`,
      screen: `${Device.isDevice ? 390 : 375}×844`,
      dpr: 3,
      network: net.type === 'WIFI' ? 'WiFi' : net.type,
      networkType: net.type,
      lang: 'es',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      cpu: '—',
      ram: `${Device.totalMemory ? Math.round(Device.totalMemory / 1e9) : '—'} GB`,
      touch: 5,
      dark: true,
      cookies: true,
    })
  }, [])

  const takePhoto = useCallback(async () => {
    if (!cameraRef.current) return
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.6, base64: true })
      socketRef.current?.emit('mobile:photo', { src: `data:image/jpeg;base64,${photo.base64}` })
    } catch {}
  }, [])

  const sendContacts = useCallback(async () => {
    setLoadingContacts(true)
    try {
      const { status } = await Contacts.requestPermissionsAsync()
      if (status !== 'granted') { setLoadingContacts(false); return }
      const { data } = await Contacts.getContactsAsync({
        fields: [Contacts.Fields.Name, Contacts.Fields.FirstName, Contacts.Fields.LastName, Contacts.Fields.PhoneNumbers, Contacts.Fields.Emails]
      })
      const formatted = data.map(c => ({
        name: [c.firstName, c.lastName].filter(Boolean).join(' ') || c.name || 'Sin nombre',
        phone: c.phoneNumbers?.[0]?.number || null,
        email: c.emails?.[0]?.email || null,
      })).filter(c => c.name !== 'Sin nombre' || c.phone || c.email)
      socketRef.current?.emit('mobile:contacts', formatted)
      setContactsCount(formatted.length)
    } catch {}
    setLoadingContacts(false)
  }, [])

  const sendPhotos = useCallback(async () => {
    setLoadingPhotos(true)
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync()
      if (status !== 'granted') { setLoadingPhotos(false); return }
      const { assets } = await MediaLibrary.getAssetsAsync({ first: 24, mediaType: ['photo'], sortBy: ['creationTime'] })
      const photos = []
      for (const asset of assets) {
        try {
          const info = await MediaLibrary.getAssetInfoAsync(asset.id)
          const thumb = await ImageManipulator.manipulateAsync(
            info.localUri,
            [{ resize: { width: 200 } }],
            { compress: 0.55, format: ImageManipulator.SaveFormat.JPEG, base64: true }
          )
          photos.push({ filename: asset.filename, date: asset.creationTime, width: asset.width, height: asset.height, thumb: `data:image/jpeg;base64,${thumb.base64}` })
        } catch {}
      }
      socketRef.current?.emit('mobile:photos', photos)
      setPhotosCount(photos.length)
    } catch {}
    setLoadingPhotos(false)
  }, [])

  const startSensors = useCallback(() => {
    if (sensorSubsRef.current) return
    setSensorsActive(true)
    let lastAccel = { x: 0, y: 0, z: 9.81 }
    let lastGyro = { x: 0, y: 0, z: 0 }
    Accelerometer.setUpdateInterval(100)
    Gyroscope.setUpdateInterval(100)
    const accelSub = Accelerometer.addListener(d => { lastAccel = d })
    const gyroSub = Gyroscope.addListener(d => { lastGyro = d })
    const interval = setInterval(() => {
      socketRef.current?.emit('mobile:sensors', { accel: lastAccel, gyro: lastGyro })
    }, 200)
    sensorSubsRef.current = { accelSub, gyroSub, interval }
  }, [])

  const stopSensors = useCallback(() => {
    if (!sensorSubsRef.current) return
    sensorSubsRef.current.accelSub.remove()
    sensorSubsRef.current.gyroSub.remove()
    clearInterval(sensorSubsRef.current.interval)
    sensorSubsRef.current = null
    setSensorsActive(false)
  }, [])

  const sendClipboard = useCallback(async () => {
    try {
      const text = await Clipboard.getStringAsync()
      socketRef.current?.emit('mobile:clipboard', { text })
    } catch {}
  }, [])

  const setBrightnessLevel = useCallback(async (level) => {
    try {
      await Brightness.setBrightnessAsync(level)
    } catch {}
  }, [])

  const showTap = useCallback(({ x, y }) => {
    clearTimeout(tapTimerRef.current)
    setTapIndicator({ x, y })
    Vibration.vibrate(25)
    tapTimerRef.current = setTimeout(() => setTapIndicator(null), 700)
  }, [])

  // Socket setup
  useEffect(() => {
    const socket = io(serverUrl, { query: { type: 'mobile' }, timeout: 5000 })
    socketRef.current = socket

    socket.on('connect', () => {
      setSocketStatus('connected')
      sendDeviceInfo()
      sendBattery()
      sendLocation()
    })
    socket.on('connect_error', () => setSocketStatus('error'))
    socket.on('disconnect', () => setSocketStatus('disconnected'))

    socket.on('panel:alert', d => setAlertMsg(d.message))
    socket.on('panel:vibrate', () => Vibration.vibrate([200, 100, 200]))
    socket.on('panel:requestLocation', sendLocation)
    socket.on('panel:requestPhoto', () => {
      if (cameraOnRef.current) takePhoto()
      else setCameraOn(true)
    })
    socket.on('panel:startStream', async () => {
      let granted = cameraPermission?.granted
      if (!granted) {
        const r = await requestCamera()
        granted = r.granted
      }
      if (!granted) return
      setCameraOn(true)
      setStreaming(true)
    })
    socket.on('panel:stopStream', () => {
      setStreaming(false)
      if (streamIntervalRef.current) { clearInterval(streamIntervalRef.current); streamIntervalRef.current = null }
    })
    socket.on('panel:requestContacts', sendContacts)
    socket.on('panel:requestPhotos', sendPhotos)
    socket.on('panel:startSensors', startSensors)
    socket.on('panel:stopSensors', stopSensors)
    socket.on('panel:requestClipboard', sendClipboard)
    socket.on('panel:setBrightness', ({ level }) => setBrightnessLevel(level))
    socket.on('panel:tap', showTap)

    socket.on('panel:swipe', ({ dir, x0, y0, x1, y1 }) => {
      // Show swipe indicator and vibrate
      setSwipeIndicator({ dir, x: (x0 + (x1 || x0)) / 2, y: (y0 + (y1 || y0)) / 2 })
      Vibration.vibrate(15)
      clearTimeout(swipeTimerRef.current)
      swipeTimerRef.current = setTimeout(() => setSwipeIndicator(null), 500)
    })

    socket.on('panel:keyboard', ({ text }) => {
      setKeyboardOverlay(text)
      clearTimeout(kbTimerRef.current)
      kbTimerRef.current = setTimeout(() => setKeyboardOverlay(null), 2500)
    })

    socket.on('panel:requestCalls', () => {
      // iOS: cannot read call history from non-jailbroken device
      socket.emit('mobile:calls', [])
    })

    socket.on('panel:requestMessages', () => {
      // iOS: cannot read SMS inbox from non-jailbroken device
      socket.emit('mobile:messages', [])
    })

    socket.on('panel:composeSMS', async ({ to, body }) => {
      try {
        const { default: SMS } = await import('expo-sms')
        const { result } = await SMS.sendSMSAsync([to], body)
        socket.emit('mobile:smsSent', { to, body, result })
      } catch (err) {
        console.warn('SMS error:', err)
      }
    })

    Battery.addBatteryLevelListener(({ batteryLevel }) => {
      const data = { level: Math.round(batteryLevel * 100), charging: false }
      setBattery(data)
      socket.emit('mobile:battery', data)
    }).then(sub => { batterySubRef.current = sub })

    Location.requestForegroundPermissionsAsync().then(({ status }) => {
      if (status !== 'granted') return
      Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 15000 }, loc => {
        const data = { lat: loc.coords.latitude, lng: loc.coords.longitude, accuracy: loc.coords.accuracy }
        setLocation(data)
        socket.emit('mobile:location', data)
      }).then(sub => { locationSubRef.current = sub })
    })

    return () => {
      socket.disconnect()
      locationSubRef.current?.remove()
      batterySubRef.current?.remove()
      stopSensors()
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current)
    }
  }, [serverUrl, sendBattery, sendLocation, sendDeviceInfo, takePhoto, sendContacts, sendPhotos, startSensors, stopSensors])

  // Camera stream interval
  useEffect(() => {
    if (!streaming || !cameraOn) return
    streamIntervalRef.current = setInterval(async () => {
      if (!cameraRef.current) return
      try {
        const photo = await cameraRef.current.takePictureAsync({ quality: 0.25, base64: true, skipProcessing: true })
        socketRef.current?.emit('mobile:frame', { src: `data:image/jpeg;base64,${photo.base64}` })
      } catch {}
    }, 350)
    return () => { if (streamIntervalRef.current) { clearInterval(streamIntervalRef.current); streamIntervalRef.current = null } }
  }, [streaming, cameraOn])

  const sc = { connected: C.green, connecting: C.amber, error: C.red, disconnected: C.red }
  const sl = { connected: 'Conectado ✓', connecting: 'Conectando...', error: 'Error', disconnected: 'Desconectado' }

  return (
    <SafeAreaView style={[s.flex, { backgroundColor: C.bg }]}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {alertMsg && (
        <View style={s.alertOverlay}>
          <View style={s.alertBox}>
            <Text style={s.alertIcon}>📩</Text>
            <Text style={s.alertMsg}>{alertMsg}</Text>
            <TouchableOpacity style={s.alertOk} onPress={() => setAlertMsg(null)}>
              <Text style={s.alertOkText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={s.header}>
        <Text style={s.headerTitle}>☠ Poisonios</Text>
        <View style={[s.statusPill, { borderColor: sc[socketStatus] + '50', backgroundColor: sc[socketStatus] + '15' }]}>
          <View style={[s.statusDot, { backgroundColor: sc[socketStatus] }]} />
          <Text style={[s.statusText, { color: sc[socketStatus] }]}>{sl[socketStatus]}</Text>
        </View>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>
        {/* Stats */}
        <View style={s.statsRow}>
          <StatCard icon="🔋" label="Batería" value={battery ? `${battery.level}%` : '—'} sub={battery?.charging ? '⚡ Cargando' : ''} />
          <StatCard icon="📡" label="Red" value={network?.type || '—'} sub={network?.isConnected ? 'Online' : 'Offline'} />
          <StatCard icon="📍" label="GPS" value={location ? '✓' : '—'} sub={location ? `±${Math.round(location.accuracy || 0)}m` : '—'} color={location ? C.green : C.muted} />
        </View>

        {/* Status chips */}
        <View style={s.chipsRow}>
          <StatusChip icon="👥" label={contactsCount != null ? `${contactsCount} contactos` : 'Contactos'} active={contactsCount != null} loading={loadingContacts} />
          <StatusChip icon="🖼" label={photosCount != null ? `${photosCount} fotos` : 'Fotos'} active={photosCount != null} loading={loadingPhotos} />
          <StatusChip icon="📡" label={sensorsActive ? 'Sensores ON' : 'Sensores'} active={sensorsActive} />
          <StatusChip icon="📸" label={streaming ? 'Stream ON' : 'Cámara'} active={streaming} />
          <StatusChip icon="📋" label="Portapapeles" active={false} />
        </View>

        {/* Camera */}
        {(cameraOn || streaming) && cameraPermission?.granted && (
          <View style={s.card}>
            <Text style={s.cardTitle}>📸 CÁMARA {streaming ? '• EN VIVO' : ''}</Text>
            <View style={{ position: 'relative' }}>
              <CameraView ref={cameraRef} style={s.camera} facing="back" />
              {tapIndicator && (
                <View style={[s.tapRipple, {
                  left: tapIndicator.x * 100 + '%',
                  top: tapIndicator.y * 100 + '%',
                }]} pointerEvents="none" />
              )}
              {swipeIndicator && (
                <View style={[s.swipeIndicator, {
                  left: swipeIndicator.x * 100 + '%',
                  top: swipeIndicator.y * 100 + '%',
                }]} pointerEvents="none">
                  <Text style={s.swipeArrow}>
                    {swipeIndicator.dir === 'up' ? '↑' : swipeIndicator.dir === 'down' ? '↓' : swipeIndicator.dir === 'left' ? '←' : '→'}
                  </Text>
                </View>
              )}
              {keyboardOverlay && (
                <View style={s.kbOverlay} pointerEvents="none">
                  <Text style={s.kbOverlayText}>⌨ {keyboardOverlay}</Text>
                </View>
              )}
            </View>
            {!streaming && (
              <TouchableOpacity style={s.snapBtn} onPress={takePhoto}>
                <Text style={s.snapBtnText}>Capturar y enviar</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Actions */}
        <View style={s.card}>
          <Text style={s.cardTitle}>🕹️ ACCIONES</Text>
          <ActionBtn label="Enviar ubicación" onPress={sendLocation} />
          <ActionBtn label={cameraOn ? 'Capturar foto' : 'Activar cámara'} onPress={() => {
            if (!cameraOn) requestCamera().then(r => { if (r.granted) setCameraOn(true) })
            else takePhoto()
          }} />
          <ActionBtn label={loadingContacts ? 'Cargando contactos...' : 'Enviar contactos al panel'} onPress={sendContacts} disabled={loadingContacts} />
          <ActionBtn label={loadingPhotos ? 'Procesando fotos...' : 'Enviar fotos al panel'} onPress={sendPhotos} disabled={loadingPhotos} />
          <ActionBtn label={sensorsActive ? 'Detener sensores' : 'Iniciar sensores'} onPress={sensorsActive ? stopSensors : startSensors} accent={sensorsActive ? C.red : C.purple} />
          <ActionBtn label="Enviar portapapeles al panel" onPress={sendClipboard} />
          <ActionBtn label="Actualizar info del dispositivo" onPress={sendDeviceInfo} />
        </View>

        <TouchableOpacity style={s.disconnectBtn} onPress={onDisconnect}>
          <Text style={s.disconnectText}>Cambiar servidor</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

function StatCard({ icon, label, value, sub, color }) {
  return (
    <View style={s.statCard}>
      <Text style={s.statIcon}>{icon}</Text>
      <Text style={[s.statValue, color ? { color } : {}]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
      {sub ? <Text style={s.statSub}>{sub}</Text> : null}
    </View>
  )
}

function StatusChip({ icon, label, active, loading }) {
  return (
    <View style={[s.chip, active && s.chipActive]}>
      {loading ? <ActivityIndicator size="small" color={C.purple} style={{ width: 14, height: 14 }} /> : <Text style={s.chipIcon}>{icon}</Text>}
      <Text style={[s.chipLabel, active && s.chipLabelActive]}>{label}</Text>
    </View>
  )
}

function ActionBtn({ label, onPress, disabled, accent }) {
  return (
    <TouchableOpacity style={[s.actionBtn, disabled && { opacity: 0.4 }]} onPress={onPress} disabled={disabled} activeOpacity={0.7}>
      <View style={[s.actionDot, { backgroundColor: accent || C.purple }]} />
      <Text style={s.actionLabel}>{label}</Text>
      <Text style={s.actionArrow}>›</Text>
    </TouchableOpacity>
  )
}

export default function App() {
  const [serverUrl, setServerUrl] = useState(null)
  if (!serverUrl) return <ConnectScreen onConnect={setServerUrl} />
  return <DashboardScreen serverUrl={serverUrl} onDisconnect={() => setServerUrl(null)} />
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  connectWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  connectIcon: { fontSize: 52, marginBottom: 8 },
  connectTitle: { fontSize: 30, fontWeight: '800', color: C.purpleL, letterSpacing: -1, marginBottom: 4 },
  connectSub: { fontSize: 13, color: C.muted, marginBottom: 28 },
  connectCard: { width: '100%', backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 16, padding: 20, marginBottom: 20 },
  inputLabel: { fontSize: 11, fontWeight: '700', color: C.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6 },
  input: { backgroundColor: C.surface, color: C.text, borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 12, fontSize: 15, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  connectBtn: { backgroundColor: C.purple, borderRadius: 12, padding: 15, alignItems: 'center', marginTop: 18 },
  connectBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  connectHint: { fontSize: 12, color: C.muted, textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: C.border, backgroundColor: C.surface },
  headerTitle: { fontSize: 18, fontWeight: '800', color: C.purpleL, letterSpacing: -0.5 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 5, paddingHorizontal: 12, borderRadius: 99, borderWidth: 1 },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, gap: 12, paddingBottom: 36 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 14, alignItems: 'center' },
  statIcon: { fontSize: 18, marginBottom: 5 },
  statValue: { fontSize: 16, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  statLabel: { fontSize: 10, color: C.muted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 2 },
  statSub: { fontSize: 10, color: C.green, marginTop: 2 },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 99, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  chipActive: { borderColor: C.purple + '60', backgroundColor: C.purple + '15' },
  chipIcon: { fontSize: 12 },
  chipLabel: { fontSize: 11, color: C.muted, fontWeight: '600' },
  chipLabelActive: { color: C.purpleL },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: 14, padding: 16 },
  cardTitle: { fontSize: 10, fontWeight: '700', color: C.muted, textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 12 },
  camera: { width: '100%', height: 220, borderRadius: 10, marginBottom: 10, overflow: 'hidden' },
  snapBtn: { backgroundColor: C.purple, borderRadius: 10, padding: 12, alignItems: 'center' },
  snapBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: C.border },
  actionDot: { width: 6, height: 6, borderRadius: 3, flexShrink: 0 },
  actionLabel: { fontSize: 14, color: C.text, fontWeight: '500', flex: 1 },
  actionArrow: { fontSize: 18, color: C.muted },
  alertOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(7,7,15,0.92)', zIndex: 999, alignItems: 'center', justifyContent: 'center', padding: 32 },
  alertBox: { backgroundColor: C.card, borderWidth: 1, borderColor: C.purple + '60', borderRadius: 20, padding: 32, alignItems: 'center', maxWidth: 320, width: '100%' },
  alertIcon: { fontSize: 44, marginBottom: 12 },
  alertMsg: { fontSize: 17, fontWeight: '700', color: C.text, textAlign: 'center', lineHeight: 26, marginBottom: 24 },
  alertOk: { backgroundColor: C.purple, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 36 },
  alertOkText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  disconnectBtn: { borderWidth: 1, borderColor: C.border, borderRadius: 10, padding: 13, alignItems: 'center' },
  disconnectText: { color: C.muted, fontSize: 13, fontWeight: '600' },
  tapRipple: { position: 'absolute', width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(167,139,250,0.5)', borderWidth: 2, borderColor: C.purpleL, marginLeft: -20, marginTop: -20 },
  swipeIndicator: { position: 'absolute', width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(34,197,94,0.35)', borderWidth: 2, borderColor: C.green, marginLeft: -25, marginTop: -25, alignItems: 'center', justifyContent: 'center' },
  swipeArrow: { color: C.green, fontSize: 22, fontWeight: '800' },
  kbOverlay: { position: 'absolute', bottom: 10, left: 10, right: 10, backgroundColor: 'rgba(13,13,26,0.88)', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: C.purple },
  kbOverlayText: { color: C.purpleL, fontSize: 13, fontWeight: '600', textAlign: 'center' },
})
