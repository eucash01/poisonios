import { useState } from 'react'
import s from './MessagesView.module.css'

function fmt(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  if (d.toDateString() === now.toDateString())
    return d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('es', { month: 'short', day: 'numeric' })
}

export default function MessagesView({ messages, onRequest, onCompose, loading, disabled }) {
  const [tab, setTab] = useState('list')
  const [to, setTo] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSend = async () => {
    if (!to.trim() || !body.trim() || disabled) return
    setSending(true)
    setSent(false)
    await onCompose?.({ to: to.trim(), body: body.trim() })
    setSending(false)
    setSent(true)
    setTimeout(() => setSent(false), 3000)
  }

  return (
    <div className={s.wrap}>
      <div className={s.header}>
        <div className={s.tabs}>
          <button className={`${s.tab} ${tab === 'list' ? s.tabActive : ''}`} onClick={() => setTab('list')}>
            Mensajes {messages ? `(${messages.length})` : ''}
          </button>
          <button className={`${s.tab} ${tab === 'compose' ? s.tabActive : ''}`} onClick={() => setTab('compose')}>
            Nuevo SMS
          </button>
        </div>
        {tab === 'list' && (
          <button className="btn btn-primary btn-sm" onClick={onRequest} disabled={disabled || loading}>
            {loading && <span className={s.spinner} />}
            {loading ? 'Cargando...' : messages ? 'Actualizar' : 'Cargar mensajes'}
          </button>
        )}
      </div>

      {tab === 'compose' && (
        <div className={s.compose}>
          <div className={s.composeInfo}>
            Al presionar "Enviar", se abrirá la app Mensajes en el iPhone con el número y texto pre-cargados. El usuario deberá confirmar el envío.
          </div>
          <div className={s.field}>
            <label className={s.label}>Para (número o contacto)</label>
            <input
              className={s.input}
              placeholder="+549XXXXXXXXX"
              value={to}
              onChange={e => setTo(e.target.value)}
              disabled={disabled}
            />
          </div>
          <div className={s.field}>
            <label className={s.label}>Mensaje</label>
            <textarea
              className={s.textarea}
              placeholder="Escribe el mensaje aquí..."
              value={body}
              onChange={e => setBody(e.target.value)}
              rows={4}
              disabled={disabled}
            />
          </div>
          <button
            className={`btn btn-primary ${s.sendBtn}`}
            onClick={handleSend}
            disabled={disabled || sending || !to.trim() || !body.trim()}
          >
            {sending ? <><span className={s.spinner} /> Enviando...</> : sent ? '✓ SMS abierto en iPhone' : 'Abrir en Mensajes del iPhone'}
          </button>
          {!disabled && (
            <div className={s.note}>
              iOS no permite enviar SMS directamente desde apps de terceros. El mensaje se abre en la app Mensajes nativa.
            </div>
          )}
          {disabled && <div className={s.note}>Esperando conexión del iPhone...</div>}
        </div>
      )}

      {tab === 'list' && (
        messages ? (
          messages.length === 0 ? (
            <div className={s.placeholder}>
              <BubbleIcon />
              <div className={s.placeholderTitle}>Sin mensajes</div>
              <div className={s.placeholderSub}>No hay mensajes sincronizados</div>
              <div className={s.iosNote}>
                iOS no permite leer la bandeja de entrada de Mensajes a apps de terceros. Solo se muestran los mensajes compuestos desde este panel.
              </div>
            </div>
          ) : (
            <div className={s.list}>
              {messages.map((m, i) => (
                <div key={i} className={`${s.msg} ${m.outgoing ? s.msgOut : s.msgIn}`}>
                  <div className={s.msgBubble}>
                    <div className={s.msgContact}>{m.to || m.from || '—'}</div>
                    <div className={s.msgBody}>{m.body}</div>
                    <div className={s.msgTime}>{fmt(m.date)}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className={s.placeholder}>
            <BubbleIcon />
            <div className={s.placeholderTitle}>Mensajes no sincronizados</div>
            <div className={s.placeholderSub}>
              {disabled
                ? 'Esperando conexión del iPhone...'
                : 'Presiona "Cargar mensajes" para ver el historial'}
            </div>
            <div className={s.iosNote}>
              iOS no permite leer la bandeja de entrada de Mensajes a apps de terceros.
              Usa la pestaña "Nuevo SMS" para enviar mensajes desde el panel.
            </div>
          </div>
        )
      )}
    </div>
  )
}

const BubbleIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
)
