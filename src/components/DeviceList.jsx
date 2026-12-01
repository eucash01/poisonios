import s from './DeviceList.module.css'

const TZ_MAP = {
  'America/Santiago': ['CL','Chile'], 'America/Lima': ['PE','Peru'],
  'America/Bogota': ['CO','Colombia'], 'America/Argentina': ['AR','Argentina'],
  'America/Mexico_City': ['MX','México'], 'America/Sao_Paulo': ['BR','Brasil'],
  'America/New_York': ['US','USA'], 'America/Los_Angeles': ['US','USA'],
  'America/Chicago': ['US','USA'], 'Europe/Madrid': ['ES','España'],
  'Europe/London': ['GB','UK'], 'Europe/Paris': ['FR','Francia'],
  'Europe/Berlin': ['DE','Alemania'], 'Asia/Tokyo': ['JP','Japón'],
  'Asia/Shanghai': ['CN','China'], 'Asia/Seoul': ['KR','Korea'],
  'Australia/Sydney': ['AU','Australia'], 'America/Caracas': ['VE','Venezuela'],
  'America/Guayaquil': ['EC','Ecuador'], 'America/Asuncion': ['PY','Paraguay'],
  'America/La_Paz': ['BO','Bolivia'], 'America/Montevideo': ['UY','Uruguay'],
}

function getFlagInfo(tz) {
  if (!tz) return ['--', '—']
  for (const [key, val] of Object.entries(TZ_MAP)) {
    if (tz.startsWith(key)) return val
  }
  const city = tz.split('/').pop()?.replace(/_/g, ' ')
  return ['--', city || '—']
}

function BatteryBar({ level, charging }) {
  const color = level == null ? 'var(--border)' : level > 50 ? 'var(--green)' : level > 20 ? 'var(--amber)' : 'var(--red)'
  return (
    <div className={s.batWrap}>
      <div className={s.batOuter}>
        <div className={s.batInner} style={{ width: `${level ?? 0}%`, background: color }} />
      </div>
      <span className={s.batLabel} style={{ color }}>
        {level != null ? `${level}%` : '—'}{charging ? ' CHG' : ''}
      </span>
    </div>
  )
}

function SignalDots({ network }) {
  const bars = network?.toLowerCase().includes('wifi') ? 4 :
               network?.toLowerCase().includes('5g') ? 5 :
               network?.toLowerCase().includes('4g') || network?.toLowerCase().includes('lte') ? 4 :
               network?.toLowerCase().includes('3g') ? 3 : 2
  return (
    <div className={s.signal}>
      {[1,2,3,4,5].map(i => (
        <div key={i} className={s.signalBar} style={{
          height: 4 + i * 2,
          background: i <= bars ? 'var(--green)' : 'var(--border)'
        }} />
      ))}
    </div>
  )
}

export default function DeviceList({ connected, deviceInfo, battery, location, mobileIp, onSelect }) {
  const [flag, country] = getFlagInfo(deviceInfo?.timezone)

  return (
    <div className={s.wrap}>
      {/* Counters */}
      <div className={s.counters}>
        <div className={`${s.counter} ${s.counterOnline}`}>
          <span className={s.counterNum}>{connected ? 1 : 0}</span>
          <span className={s.counterLabel}>ONLINE</span>
          <span className={s.counterDot} style={{ background: 'var(--green)' }} />
        </div>
        <div className={`${s.counter} ${s.counterOffline}`}>
          <span className={s.counterNum}>{connected ? 0 : 1}</span>
          <span className={s.counterLabel}>OFFLINE</span>
          <span className={s.counterDot} style={{ background: 'var(--text-muted)' }} />
        </div>
      </div>

      {/* Table */}
      <div className={s.tableWrap}>
        <div className={s.tableHead}>
          <span>FLAG</span>
          <span>DISPOSITIVO</span>
          <span>PAÍS</span>
          <span>iOS</span>
          <span>IP</span>
          <span>BATERÍA</span>
          <span>RED</span>
          <span>ESTADO</span>
        </div>

        {connected && deviceInfo ? (
          <div className={s.tableRow} onClick={onSelect}>
            {/* Flag / country code */}
            <span className={s.flag}>{flag}</span>

            {/* Device */}
            <div className={s.deviceCell}>
              <div className={s.deviceApple}>
                <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                </svg>
              </div>
              <div>
                <div className={s.deviceName}>{deviceInfo.model}</div>
                <div className={s.deviceSub}>{deviceInfo.network?.toUpperCase() || 'WiFi'}</div>
              </div>
            </div>

            {/* Country */}
            <span className={s.cell}>{country}</span>

            {/* iOS */}
            <span className={s.cell}>{deviceInfo.os?.replace('iOS ', '') || '—'}</span>

            {/* IP */}
            <div className={s.ipCell}>
              <span>{mobileIp || '—'}</span>
              {location && <span className={s.ipSub}>{location.lat?.toFixed(2)}, {location.lng?.toFixed(2)}</span>}
            </div>

            {/* Battery */}
            <BatteryBar level={battery?.level} charging={battery?.charging} />

            {/* Signal */}
            <SignalDots network={deviceInfo.network} />

            {/* Status */}
            <div className={s.statusBadge}>
              <span className={s.statusDot} />
              ACTIVO
            </div>
          </div>
        ) : (
          <div className={s.emptyRow} onClick={onSelect} style={{ cursor: 'pointer' }}>
            <div className={s.emptyDot} />
            <span>Esperando conexión del iPhone...</span>
            <span style={{ marginLeft: 'auto', fontSize: 11, opacity: .5 }}>Abrir panel →</span>
          </div>
        )}
      </div>
    </div>
  )
}
