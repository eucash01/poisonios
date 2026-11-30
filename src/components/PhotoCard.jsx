import s from './PhotoCard.module.css'

export default function PhotoCard({ photo }) {
  return (
    <div className="card">
      <div className="card-title">Última foto</div>
      <div className={s.photoBox}>
        {photo ? (
          <img src={photo.src} alt="foto iPhone" className={s.img} />
        ) : (
          <div className={s.empty}>
            <span className={s.emptyIcon}>—</span>
            <span>Sin foto aún</span>
          </div>
        )}
      </div>
      {photo && <div className={s.time}>Tomada a las {photo.time}</div>}
    </div>
  )
}
