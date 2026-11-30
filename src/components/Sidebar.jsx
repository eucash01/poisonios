import s from './Sidebar.module.css'

const LogoIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a9 9 0 0 1 9 9c0 3.18-1.65 5.97-4.13 7.59L16 22H8l-.87-3.41A9 9 0 0 1 3 11a9 9 0 0 1 9-9z"/>
    <circle cx="9" cy="11" r="1.4" fill="currentColor" stroke="none"/>
    <circle cx="15" cy="11" r="1.4" fill="currentColor" stroke="none"/>
  </svg>
)

const Icons = {
  dashboard: () => (
    <svg width="17" height="17" viewBox="0 0 18 18" fill="currentColor">
      <rect x="1" y="1" width="7" height="7" rx="1.5"/>
      <rect x="10" y="1" width="7" height="7" rx="1.5"/>
      <rect x="1" y="10" width="7" height="7" rx="1.5"/>
      <rect x="10" y="10" width="7" height="7" rx="1.5"/>
    </svg>
  ),
  device: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="2" width="14" height="20" rx="3"/>
      <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/>
    </svg>
  ),
  contacts: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  ),
  sensors: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 12h2l3-9 3 18 3-9 3 9 3-18 2 9h1"/>
    </svg>
  ),
  media: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <polyline points="21 15 16 10 5 21"/>
    </svg>
  ),
  ipa: () => (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
      <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
      <line x1="12" y1="22.08" x2="12" y2="12"/>
    </svg>
  ),
}

const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'device',    label: 'Dispositivo' },
  { id: 'contacts',  label: 'Contactos' },
  { id: 'sensors',   label: 'Sensores' },
  { id: 'media',     label: 'Galería de fotos' },
  { id: 'ipa',       label: 'IPA Builder' },
]

export default function Sidebar({ view, setView, connected }) {
  return (
    <aside className={s.sidebar}>
      <div className={s.logo}>
        <LogoIcon />
      </div>

      <nav className={s.nav}>
        {NAV.map(({ id, label }) => {
          const Icon = Icons[id]
          return (
            <button
              key={id}
              className={`${s.item} ${view === id ? s.active : ''}`}
              onClick={() => setView(id)}
              data-tooltip={label}
            >
              <Icon />
              {view === id && <span className={s.activeBar} />}
            </button>
          )
        })}
      </nav>

      <div className={s.spacer} />

      <div className={s.bottom}>
        <div
          className={`${s.statusDot} ${connected ? s.on : s.off}`}
          title={connected ? 'iPhone online' : 'Sin dispositivo'}
        />
      </div>
    </aside>
  )
}
