import { CheckIcon } from './Icons'
import { ORDER_STEPS, stepIndex } from '../data/orderStatus'
import './OrderSteps.css'

const fmtWhen = (iso) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })

// The delivery steps of an order (placed → delivered), with the time each step was reached
// and the shop's short update under earlier steps. In a row on wide screens, a list on phones.
// Used on the Track Order page and on the "order placed" screen. Not for cancelled orders.
export default function OrderSteps({ status, createdAt, statusAt, notes }) {
  const reached = Math.max(0, stepIndex(status))
  const when = (s) => (s === 'new' ? createdAt : statusAt?.[s])

  return (
    <ol className="track-steps" aria-label="Delivery progress">
      {ORDER_STEPS.map((st, i) => (
        <li key={st.value} className={(i <= reached ? 'done' : '') + (i === reached ? ' current' : '')}
          aria-current={i === reached ? 'step' : undefined}>
          <span className="track-dot">{i <= reached && <CheckIcon size={14} />}</span>
          <div className="track-step-text">
            <strong>{st.label}</strong>
            {i <= reached && when(st.value) && <small>{fmtWhen(when(st.value))}</small>}
            {i < reached && notes?.[st.value] && <small className="track-step-note">{notes[st.value]}</small>}
          </div>
        </li>
      ))}
    </ol>
  )
}
