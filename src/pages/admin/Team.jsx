import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { CloseIcon, EditIcon, PlusIcon, TrashIcon } from '../../components/Icons'
import PasswordInput from './PasswordInput'
import { dateTime } from './util'

// Team tab (owner only): staff accounts that can use the admin panel.
export default function Team({ me, setToast, onMeChanged }) {
  const [team, setTeam] = useState(null) // null = loading
  const [loadError, setLoadError] = useState('')
  const [adding, setAdding] = useState(false)
  const [transfer, setTransfer] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('admin_users').select('*').order('created_at')
    setLoadError(error ? error.message : '')
    setTeam(data || [])
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    load()
  }, [load])

  async function call(fn, args, done) {
    const { error } = await supabase.rpc(fn, args)
    if (error) return setToast(error.message)
    setToast(done)
    load()
  }

  function rename(m) {
    const name = window.prompt('New name for ' + m.email, m.name)
    if (name && name.trim() && name.trim() !== m.name) call('admin_update_staff', { p_user: m.user_id, p_name: name.trim() }, 'Name updated.')
  }
  function setActive(m, active) {
    if (!active && !window.confirm(`Turn off ${m.name}? They will be logged out from every device right away and cannot log in to the admin panel.`)) return
    call('admin_update_staff', { p_user: m.user_id, p_active: active }, active ? `${m.name} can use the admin panel again.` : `${m.name} is turned off and logged out everywhere.`)
  }
  function remove(m) {
    if (!window.confirm(`Remove ${m.name} from the team? They will be logged out everywhere. (Their login account stays in Supabase; you can delete it there.)`)) return
    call('admin_remove_staff', { p_user: m.user_id }, `${m.name} removed from the team.`)
  }

  const staff = (team || []).filter((m) => m.role === 'staff')

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Team</h1>
          <p className="adm-muted">People who can log in to this admin panel. Only you (the owner) can see this page.</p>
        </div>
        <div className="adm-head-actions">
          <button className="adm-btn adm-btn-ghost" onClick={() => setTransfer(true)} disabled={!staff.some((m) => m.active)}
            title={staff.some((m) => m.active) ? '' : 'Add an active staff member first'}>
            Change owner
          </button>
          <button className="adm-btn adm-btn-dark" onClick={() => setAdding(true)}><PlusIcon size={16} /> Add staff</button>
        </div>
      </div>

      {loadError && <p className="adm-error">{loadError}</p>}

      <div className="adm-card adm-table-card">
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Added</th><th /></tr>
            </thead>
            <tbody>
              {(team || []).map((m) => (
                <tr key={m.user_id} className={m.active ? '' : 'adm-row-off'}>
                  <td><strong>{m.name || '—'}</strong>{m.email === me.email && <span className="adm-muted"> (you)</span>}</td>
                  <td>{m.email}</td>
                  <td><span className={'adm-status-pill ' + (m.role === 'owner' ? 'is-owner' : '')}>{m.role === 'owner' ? '★ Owner' : 'Staff'}</span></td>
                  <td><span className={'adm-status-pill ' + (m.active ? 'is-delivered' : 'is-cancelled')}>{m.active ? 'Active' : 'Turned off'}</span></td>
                  <td className="adm-muted">{dateTime(m.created_at)}</td>
                  <td>
                    <div className="adm-row-actions">
                      <button className="adm-icon-btn" title="Rename" onClick={() => rename(m)}><EditIcon size={16} /></button>
                      {m.role === 'staff' && (
                        <>
                          <button className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setActive(m, !m.active)}>
                            {m.active ? 'Turn off' : 'Turn on'}
                          </button>
                          <button className="adm-icon-btn adm-danger" title="Remove from team" onClick={() => remove(m)}><TrashIcon size={16} /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {team === null && <p className="adm-empty">Loading team…</p>}
          {team && staff.length === 0 && <p className="adm-empty">No staff yet. Click “Add staff” to give someone their own login.</p>}
        </div>
      </div>

      <div className="adm-card adm-section adm-help">
        <h2>How to add a staff member</h2>
        <ol>
          <li>Open <strong>Supabase</strong> → <strong>Authentication</strong> → <strong>Users</strong> → <strong>Add user</strong> → <strong>Create new user</strong>.</li>
          <li>Type their email and a password, keep <strong>“Auto Confirm User”</strong> ticked, and click <strong>Create user</strong>.</li>
          <li>Come back here, click <strong>Add staff</strong>, and type their name and the same email.</li>
          <li>Share the email and password with them. They can change the password after logging in.</li>
        </ol>
        <p className="adm-hint">Turned off or removed staff are logged out from every device immediately.</p>
      </div>

      {adding && (
        <AddStaffDialog onClose={() => setAdding(false)}
          onDone={(name) => { setAdding(false); setToast(`${name} added. They can log in now.`); load() }} />
      )}
      {transfer && (
        <TransferDialog staff={staff.filter((m) => m.active)} onClose={() => setTransfer(false)}
          onDone={(name) => { setTransfer(false); setToast(`${name} is now the owner. You are staff now.`); onMeChanged() }} />
      )}
    </>
  )
}

function AddStaffDialog({ onClose, onDone }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('admin_add_staff', { p_email: email.trim(), p_name: name.trim() })
    setBusy(false)
    if (error) return setError(error.message)
    onDone(name.trim() || email.trim())
  }

  return (
    <div className="adm-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="adm-card adm-modal" onSubmit={submit}>
        <div className="adm-modal-head">
          <h2>Add staff</h2>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon size={16} /></button>
        </div>
        <p className="adm-hint">First create their login in Supabase → Authentication → Users → Add user. Then type the same email here.</p>
        <label className="adm-field">
          <span>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahul" required autoFocus />
        </label>
        <label className="adm-field">
          <span>Email (same as in Supabase)</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="adm-btn adm-btn-dark" disabled={busy}>{busy ? 'Adding…' : 'Add staff'}</button>
        </div>
      </form>
    </div>
  )
}

function TransferDialog({ staff, onClose, onDone }) {
  const [user, setUser] = useState(staff[0]?.user_id || '')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const picked = staff.find((m) => m.user_id === user)

  async function submit(e) {
    e.preventDefault()
    if (!picked) return
    setBusy(true)
    setError('')
    const { error } = await supabase.rpc('admin_transfer_owner', { p_user: user, p_password: password })
    setBusy(false)
    if (error) return setError(error.message)
    onDone(picked.name)
  }

  return (
    <div className="adm-modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="adm-card adm-modal" onSubmit={submit}>
        <div className="adm-modal-head">
          <h2>Change owner</h2>
          <button type="button" className="adm-icon-btn" onClick={onClose} aria-label="Close"><CloseIcon size={16} /></button>
        </div>
        <label className="adm-field">
          <span>New owner</span>
          <select value={user} onChange={(e) => setUser(e.target.value)}>
            {staff.map((m) => <option key={m.user_id} value={m.user_id}>{m.name} ({m.email})</option>)}
          </select>
        </label>
        <p className="adm-warn">
          {picked?.name} will get full control: the Team and Devices tabs, and can log you out or turn you off.
          You will become staff.
        </p>
        <label className="adm-field">
          <span>Your password (to confirm)</span>
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" required />
        </label>
        {error && <p className="adm-error">{error}</p>}
        <div className="adm-modal-actions">
          <button type="button" className="adm-btn adm-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="adm-btn adm-btn-dark" disabled={busy || !password}>{busy ? 'Changing…' : 'Make owner'}</button>
        </div>
      </form>
    </div>
  )
}
