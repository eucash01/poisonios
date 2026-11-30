import { useState } from 'react'
import s from './Controls.module.css'

export default function Controls({ disabled, onAlert, onVibrate, onPhoto, onLocation }) {
  const [msg, setMsg] = useState('')

  const send = () => {
    if (!msg.trim()) return
    onAlert(msg.trim())
    setMsg('')
  }

  return (
    <div className="card">
      <div className="card-title">Controles remotos</div>
      <div className={s.controls}>
        <div className={s.msgRow}>
          <input
            className="input"
            placeholder="Escribe un mensaje al iPhone..."
            value={msg}
            onChange={e => setMsg(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && send()}
            disabled={disabled}
          />
          <button className="btn btn-primary" onClick={send} disabled={disabled || !msg.trim()}>
            Enviar
          </button>
        </div>
        <div className={s.btnRow}>
          <button className="btn btn-green" onClick={onLocation} disabled={disabled}>
            Ubicación
          </button>
          <button className="btn btn-primary" onClick={onPhoto} disabled={disabled}>
            Foto
          </button>
          <button className="btn btn-amber" onClick={onVibrate} disabled={disabled}>
            Vibrar
          </button>
        </div>
      </div>
    </div>
  )
}
