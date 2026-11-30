import { useState } from 'react'
import s from './OfflineOverlay.module.css'

export default function OfflineBanner({ netIfaces }) {
  const [ip, setIp] = useState('')
  const [port, setPort] = useState('3000')
  const [copied, setCopied] = useState(false)

  const selectedIp = ip || netIfaces[0] || ''
  const mobileUrl = selectedIp ? `http://${selectedIp}:${port}/mobile.html` : ''

  const copy = async () => {
    if (!mobileUrl) return
    await navigator.clipboard.writeText(mobileUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={s.banner}>
      <div className={s.bannerLeft}>
        <div className={s.bannerDot} />
        <span className={s.bannerTitle}>iPhone desconectado</span>
        <span className={s.bannerSub}>Abre la URL en Safari (misma WiFi)</span>
      </div>

      <div className={s.genRow}>
        {netIfaces.length > 0 ? (
          <select className={`input ${s.ipSel}`} value={ip} onChange={e => setIp(e.target.value)}>
            {netIfaces.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
        ) : (
          <input className={`input ${s.ipInput}`} placeholder="192.168.1.x" value={ip} onChange={e => setIp(e.target.value)} />
        )}
        <span className={s.colon}>:</span>
        <input className={`input ${s.portInput}`} value={port} onChange={e => setPort(e.target.value)} />
      </div>

      {mobileUrl && (
        <div className={s.urlPill}>
          <code className={s.urlCode}>{mobileUrl}</code>
          <button className={`btn btn-ghost btn-sm ${s.copyBtn}`} onClick={copy}>
            {copied ? '✓ Copiado' : 'Copiar'}
          </button>
        </div>
      )}
    </div>
  )
}
