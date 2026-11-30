import { useState } from 'react'
import s from './ContactsView.module.css'

export default function ContactsView({ contacts, onRequest, loading, disabled }) {
  const [search, setSearch] = useState('')

  const filtered = !contacts ? [] : contacts.filter(c =>
    (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (c.phone || '').includes(search) ||
    (c.email || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>Contactos</div>
          {contacts && <span className={s.badge}>{contacts.length}</span>}
        </div>
        <button
          className={`btn btn-primary btn-sm`}
          onClick={onRequest}
          disabled={disabled || loading}
        >
          {loading ? <span className={s.spinner} /> : null}
          {loading ? 'Cargando...' : contacts ? 'Actualizar' : 'Cargar agenda'}
        </button>
      </div>

      {contacts ? (
        <>
          <div className={s.searchWrap}>
            <SearchIcon />
            <input
              className={s.searchInput}
              placeholder={`Buscar entre ${contacts.length} contactos...`}
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button className={s.clearBtn} onClick={() => setSearch('')}>✕</button>
            )}
          </div>

          <div className={s.table}>
            <div className={s.tableHead}>
              <span>Nombre</span>
              <span>Teléfono</span>
              <span>Email</span>
            </div>
            <div className={s.tableBody}>
              {filtered.slice(0, 300).map((c, i) => (
                <div key={i} className={s.row}>
                  <div className={s.nameCell}>
                    <div className={s.avatar}>{(c.name || '?')[0].toUpperCase()}</div>
                    <span className={s.name}>{c.name || 'Sin nombre'}</span>
                  </div>
                  <span className={s.phone}>{c.phone || <span className={s.empty}>—</span>}</span>
                  <span className={s.email}>{c.email || <span className={s.empty}>—</span>}</span>
                </div>
              ))}
              {filtered.length > 300 && (
                <div className={s.more}>+{filtered.length - 300} contactos más</div>
              )}
              {filtered.length === 0 && search && (
                <div className={s.noResults}>Sin resultados para "{search}"</div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className={s.placeholder}>
          <div className={s.placeholderIcon}>
            <PeopleIcon />
          </div>
          <div className={s.placeholderTitle}>Agenda no sincronizada</div>
          <div className={s.placeholderSub}>
            {disabled ? 'Esperando que el iPhone se conecte...' : 'Presiona "Cargar agenda" para ver los contactos del iPhone'}
          </div>
        </div>
      )}
    </div>
  )
}

const SearchIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
    <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
  </svg>
)

const PeopleIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
    <circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
)
