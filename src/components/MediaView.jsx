import { useState } from 'react'
import s from './MediaView.module.css'

export default function MediaView({ photos, onRequest, loading, disabled }) {
  const [lightbox, setLightbox] = useState(null)

  return (
    <div className={s.wrap}>
      {lightbox && (
        <div className={s.lightbox} onClick={() => setLightbox(null)}>
          <div className={s.lightboxInner} onClick={e => e.stopPropagation()}>
            <img src={lightbox.thumb} className={s.lightboxImg} alt={lightbox.filename} />
            <div className={s.lightboxMeta}>
              <span className={s.lightboxName}>{lightbox.filename}</span>
              <span className={s.lightboxDate}>
                {lightbox.width}×{lightbox.height} · {new Date(lightbox.date).toLocaleDateString('es', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </div>
            <button className={s.lightboxClose} onClick={() => setLightbox(null)}>✕</button>
          </div>
        </div>
      )}

      <div className={s.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>Fotos recientes</div>
          {photos && <span className={s.badge}>{photos.length}</span>}
        </div>
        <button
          className="btn btn-primary btn-sm"
          onClick={onRequest}
          disabled={disabled || loading}
        >
          {loading ? <span className={s.spinner} /> : null}
          {loading ? 'Cargando...' : photos ? 'Actualizar' : 'Cargar fotos'}
        </button>
      </div>

      {photos ? (
        <div className={s.grid}>
          {photos.map((p, i) => (
            <div key={i} className={s.thumb} onClick={() => setLightbox(p)}>
              <img src={p.thumb} className={s.thumbImg} alt={p.filename} />
              <div className={s.thumbOverlay}>
                <span className={s.thumbDate}>
                  {new Date(p.date).toLocaleDateString('es', { day: '2-digit', month: 'short' })}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={s.placeholder}>
          <div className={s.placeholderIcon}>
            <PhotoIcon />
          </div>
          <div className={s.placeholderTitle}>Galería no sincronizada</div>
          <div className={s.placeholderSub}>
            {disabled
              ? 'Esperando conexión del iPhone...'
              : 'Presiona "Cargar fotos" para ver las fotos recientes del iPhone'}
          </div>
        </div>
      )}
    </div>
  )
}

const PhotoIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
  </svg>
)
