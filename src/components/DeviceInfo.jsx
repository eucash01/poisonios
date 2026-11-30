import s from './DeviceInfo.module.css'

function Row({ label, value, badge }) {
  return (
    <div className={s.row}>
      <span className={s.key}>{label}</span>
      {badge ? (
        <span className={`badge badge-purple ${s.val}`}>{value || '—'}</span>
      ) : (
        <span className={s.val}>{value || '—'}</span>
      )}
    </div>
  )
}

export default function DeviceInfo({ info }) {
  return (
    <div className="card">
      <div className="card-title">Sistema</div>
      <div className={s.list}>
        <Row label="Idioma" value={info?.lang} />
        <Row label="Zona horaria" value={info?.timezone} />
        <Row label="CPU cores" value={info?.cpu ? `${info.cpu} cores` : null} />
        <Row label="Memoria" value={info?.ram ? `${info.ram} GB` : null} />
        <Row label="Touch points" value={info?.touch} />
        <Row label="Dark mode" value={info?.dark != null ? (info.dark ? 'Sí 🌑' : 'No ☀️') : null} />
        <Row label="Cookies" value={info?.cookies != null ? (info.cookies ? 'Sí' : 'No') : null} />
      </div>
    </div>
  )
}
