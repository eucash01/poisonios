import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import { networkInterfaces } from 'os'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import { spawn } from 'child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
const server = createServer(app)
const io = new Server(server, { cors: { origin: '*' } })

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return res.sendStatus(200)
  next()
})

app.use(express.static(join(__dirname, 'dist')))
app.use(express.static(join(__dirname, 'public')))

const state = { mobileConnected: false, location: null, battery: null, deviceInfo: null }

function getLocalIPs() {
  const ifaces = networkInterfaces()
  const ips = []
  for (const list of Object.values(ifaces)) {
    for (const iface of list) {
      if (iface.family === 'IPv4' && !iface.internal) ips.push(iface.address)
    }
  }
  return ips
}

app.use(express.json())

app.get('/api/interfaces', (_, res) => {
  res.json({ ips: getLocalIPs(), port: PORT })
})

// ---- EAS Build via SSE ----
let buildProcess = null
const buildClients = new Set()

app.get('/api/build/stream', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.flushHeaders()
  buildClients.add(res)
  req.on('close', () => buildClients.delete(res))
})

function sendBuildEvent(data) {
  const msg = `data: ${JSON.stringify(data)}\n\n`
  for (const client of buildClients) client.write(msg)
}

app.post('/api/build/start', (req, res) => {
  if (buildProcess) return res.status(409).json({ error: 'Build ya en progreso' })
  const profile = req.body?.profile || 'preview'
  const mobileDir = join(__dirname, 'mobile-app')

  res.json({ ok: true, profile })

  buildProcess = spawn('npx', ['eas', 'build', '--platform', 'ios', '--profile', profile, '--non-interactive'], {
    cwd: mobileDir, shell: true
  })

  buildProcess.stdout.on('data', d => {
    const lines = d.toString().split('\n').filter(Boolean)
    lines.forEach(line => {
      sendBuildEvent({ type: 'log', msg: line })
      const urlMatch = line.match(/https?:\/\/expo\.dev\/artifacts\/[^\s]+/)
      if (urlMatch) sendBuildEvent({ type: 'success', url: urlMatch[0] })
    })
  })

  buildProcess.stderr.on('data', d => {
    d.toString().split('\n').filter(Boolean).forEach(line => sendBuildEvent({ type: 'log', msg: line }))
  })

  buildProcess.on('close', code => {
    if (code !== 0) sendBuildEvent({ type: 'error', msg: `Build terminó con código ${code}` })
    buildProcess = null
  })
})

io.on('connection', socket => {
  const isPanel = socket.handshake.query.type === 'panel'
  const isMobile = socket.handshake.query.type === 'mobile'

  if (isMobile) {
    state.mobileConnected = true
    console.log('📱 iPhone conectado:', socket.id)
    io.to('panel').emit('mobile:status', { connected: true })
  }

  if (isPanel) {
    socket.join('panel')
    console.log('🖥️  Panel conectado:', socket.id)
    socket.emit('state:sync', { mobileConnected: state.mobileConnected })
  }

  socket.on('mobile:location', d => { state.location = d; io.to('panel').emit('mobile:location', d) })
  socket.on('mobile:battery', d => { state.battery = d; io.to('panel').emit('mobile:battery', d) })
  socket.on('mobile:info', d => { state.deviceInfo = d; io.to('panel').emit('mobile:info', d) })
  socket.on('mobile:photo', d => io.to('panel').emit('mobile:photo', d))
  socket.on('mobile:frame', d => io.to('panel').emit('mobile:frame', d))

  socket.on('panel:alert', d => io.emit('panel:alert', d))
  socket.on('panel:requestLocation', () => io.emit('panel:requestLocation'))
  socket.on('panel:requestPhoto', () => io.emit('panel:requestPhoto'))
  socket.on('panel:vibrate', () => io.emit('panel:vibrate'))
  socket.on('panel:startStream', () => io.emit('panel:startStream'))
  socket.on('panel:stopStream', () => io.emit('panel:stopStream'))
  socket.on('mobile:contacts', d => io.to('panel').emit('mobile:contacts', d))
  socket.on('mobile:photos', d => io.to('panel').emit('mobile:photos', d))
  socket.on('mobile:sensors', d => io.to('panel').emit('mobile:sensors', d))
  socket.on('panel:requestContacts', () => io.emit('panel:requestContacts'))
  socket.on('panel:requestPhotos', () => io.emit('panel:requestPhotos'))
  socket.on('panel:startSensors', () => io.emit('panel:startSensors'))
  socket.on('panel:stopSensors', () => io.emit('panel:stopSensors'))
  socket.on('panel:requestClipboard', () => io.emit('panel:requestClipboard'))
  socket.on('mobile:clipboard', d => io.to('panel').emit('mobile:clipboard', d))
  socket.on('panel:setBrightness', d => io.emit('panel:setBrightness', d))
  socket.on('panel:tap', d => io.emit('panel:tap', d))

  socket.on('disconnect', () => {
    if (isMobile) {
      state.mobileConnected = false
      console.log('📱 iPhone desconectado')
      io.to('panel').emit('mobile:status', { connected: false })
    }
  })
})

const PORT = process.env.PORT || 3000
server.listen(PORT, '0.0.0.0', () => {
  const ips = getLocalIPs()
  console.log('\n🚀 Servidor corriendo!\n')
  console.log(`  🖥️  Dashboard: http://localhost:5173`)
  ips.forEach(ip => console.log(`  📱 iPhone:    http://${ip}:${PORT}/mobile.html`))
  console.log()
})
