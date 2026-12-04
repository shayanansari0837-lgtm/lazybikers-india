import { useState } from 'react'
import { EyeIcon, EyeOffIcon } from '../../components/Icons'

// Password box with a show / hide button.
export default function PasswordInput({ value, onChange, ...rest }) {
  const [show, setShow] = useState(false)
  return (
    <div className="adm-password">
      <input type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} {...rest} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? 'Hide password' : 'Show password'}
        title={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
      </button>
    </div>
  )
}
