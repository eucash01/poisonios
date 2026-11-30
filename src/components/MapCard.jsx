import s from './MapCard.module.css'

export default function MapCard({ location, onRequest, disabled }) {
  return (
    <div className="card">
      <div className="card-title">Ubicación GPS</div>

      <div className={s.mapBox}>
        {location ? (
          <iframe
            title="map"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${location.lng - 0.008},${location.lat - 0.008},${location.lng + 0.008},${location.lat + 0.008}&layer=mapnik&marker=${location.lat},${location.lng}`}
          />
        ) : (
          <span className={s.empty}>Sin ubicación</span>
        )}
      </div>

      <div className={s.infoRow}>
        <div className={s.coord}>
          <span className={s.coordKey}>Lat</span>
          <span className={`mono ${s.coordVal}`}>{location ? location.lat.toFixed(6) : '—'}</span>
        </div>
        <div className={s.coord}>
          <span className={s.coordKey}>Lng</span>
          <span className={`mono ${s.coordVal}`}>{location ? location.lng.toFixed(6) : '—'}</span>
        </div>
        <div className={s.coord}>
          <span className={s.coordKey}>Precisión</span>
          <span className={`mono ${s.coordVal}`}>{location?.accuracy ? `±${Math.round(location.accuracy)}m` : '—'}</span>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onRequest} disabled={disabled}>
          Actualizar
        </button>
      </div>
    </div>
  )
}
