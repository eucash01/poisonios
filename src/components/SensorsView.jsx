import s from './SensorsView.module.css'

function AxisBar({ label, value, max = 12 }) {
  const pct = Math.min(100, (Math.abs(value || 0) / max) * 100)
  const isPos = (value || 0) >= 0
  return (
    <div className={s.axisRow}>
      <span className={s.axisLabel}>{label}</span>
      <div className={s.track}>
        <div
          className={s.fill}
          style={{
            width: `${pct}%`,
            background: isPos ? 'var(--accent)' : 'var(--red)',
          }}
        />
      </div>
      <span className={s.axisVal}>{value != null ? value.toFixed(3) : '—'}</span>
    </div>
  )
}

function SensorPanel({ title, data, unit }) {
  return (
    <div className={s.sensorPanel}>
      <div className={s.panelTitle}>{title} <span className={s.unit}>{unit}</span></div>
      <AxisBar label="X" value={data?.x} />
      <AxisBar label="Y" value={data?.y} />
      <AxisBar label="Z" value={data?.z} />
    </div>
  )
}

export default function SensorsView({ sensors, streaming, onStart, onStop, disabled }) {
  const hasData = sensors?.accel != null

  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>Sensores</div>
          {streaming && (
            <div className={s.liveChip}>
              <span className={s.liveDot} />
              EN VIVO
            </div>
          )}
        </div>
        <button
          className={`btn ${streaming ? 'btn-red' : 'btn-primary'} btn-sm`}
          onClick={streaming ? onStop : onStart}
          disabled={disabled}
        >
          {streaming ? 'Detener' : 'Iniciar sensores'}
        </button>
      </div>

      {hasData ? (
        <div className={s.panels}>
          <SensorPanel title="Acelerómetro" unit="m/s²" data={sensors.accel} />
          <SensorPanel title="Giroscopio" unit="rad/s" data={sensors.gyro} />
        </div>
      ) : (
        <div className={s.placeholder}>
          <div className={s.placeholderIcon}>
            <WaveIcon />
          </div>
          <div className={s.placeholderTitle}>Sensores inactivos</div>
          <div className={s.placeholderSub}>
            {disabled
              ? 'Esperando conexión del iPhone...'
              : 'Activa para ver acelerómetro y giroscopio en tiempo real'}
          </div>
        </div>
      )}

      {hasData && (
        <div className={s.legend}>
          <span className={s.legendDot} style={{ background: 'var(--accent)' }} /> Positivo
          <span className={s.legendDot} style={{ background: 'var(--red)' }} /> Negativo
        </div>
      )}
    </div>
  )
}

const WaveIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12h2l3-9 3 18 3-9 3 9 3-18 2 9h1"/>
  </svg>
)
