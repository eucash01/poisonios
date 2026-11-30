import s from './HeroStats.module.css'

const AppleIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
  </svg>
)

function BatteryRing({ level, charging }) {
  const r = 32
  const circ = 2 * Math.PI * r
  const pct = typeof level === 'number' ? level : 0
  const offset = circ - (pct / 100) * circ
  const color = pct > 50 ? 'var(--green)' : pct > 20 ? 'var(--amber)' : 'var(--red)'

  return (
    <div className={s.ringWrap}>
      <svg width="76" height="76" viewBox="0 0 76 76" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="38" cy="38" r={r} fill="none" stroke="var(--border-bright)" strokeWidth="6" />
        <circle
          cx="38" cy="38" r={r}
          fill="none"
          stroke={level == null ? 'var(--border-bright)' : color}
          strokeWidth="6" strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={level == null ? circ : offset}
          style={{ transition: 'stroke-dashoffset 1s ease, stroke 0.4s' }}
        />
      </svg>
      <div className={s.ringLabel}>
        <span className={s.ringPct}>{level != null ? `${level}%` : '—'}</span>
        {charging && <span className={s.ringCharge}>⚡</span>}
      </div>
    </div>
  )
}

export default function HeroStats({ deviceInfo, battery }) {
  return (
    <div className={`card ${s.deviceCard}`}>
      <div className={s.deviceIcon}>
        <AppleIcon />
      </div>

      <div className={s.deviceInfo}>
        <div className={s.deviceName}>{deviceInfo?.model || 'Sin dispositivo'}</div>
        <div className={s.deviceOS}>{deviceInfo?.os || 'Esperando conexión...'}</div>

        {deviceInfo && (
          <div className={s.chips}>
            {deviceInfo.lang      && <span className={s.chip}>{deviceInfo.lang}</span>}
            {deviceInfo.network   && <span className={s.chip}>{deviceInfo.network.toUpperCase()}</span>}
            {deviceInfo.cpu       && <span className={s.chip}>{deviceInfo.cpu} cores</span>}
            {deviceInfo.ram       && <span className={s.chip}>{deviceInfo.ram} GB</span>}
            {deviceInfo.timezone  && <span className={s.chip}>{deviceInfo.timezone.split('/').pop()}</span>}
            {deviceInfo.screen    && <span className={s.chip}>{deviceInfo.screen}</span>}
            {deviceInfo.dark != null && (
              <span className={s.chip}>{deviceInfo.dark ? 'Dark' : 'Light'}</span>
            )}
          </div>
        )}
      </div>

      {battery != null && (
        <>
          <div className={s.sep} />
          <div className={s.batSection}>
            <BatteryRing level={battery?.level} charging={battery?.charging} />
            {battery?.charging && <div className={s.chargingLabel}>Cargando</div>}
          </div>
        </>
      )}
    </div>
  )
}
