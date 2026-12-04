import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { LogoutIcon } from '../../components/Icons'
import { dateTime, deviceName, isPhone, timeAgo } from './util'

// Logged-in devices tab (owner only): every place the admin panel is logged in, with logout buttons.
export default function Devices({ setToast }) {
  const [sessions, setSessions] = useState(null) // null = loading
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('admin_sessions')
    setLoadError(error ? error.message : '')
    setSessions(data || [])
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data fetch
    load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [load])

  // One group per person, the owner's own group first.
  const groups = useMemo(() => {
    const byUser = new Map()
    for (const s of sessions || []) {
      const g = byUser.get(s.user_id) || { user_id: s.user_id, name: s.name, email: s.email, role: s.role, active: s.active, list: [] }
      g.list.push(s)
      byUser.set(s.user_id, g)
    }
    return [...byUser.values()].sort((a, b) => (b.role === 'owner') - (a.role === 'owner'))
  }, [sessions])

  const others = (sessions || []).filter((s) => !s.current)

  async function logout(ids, what) {
    if (!ids.length) return
    if (!window.confirm(`Log out ${what}?`)) return
    setBusy(true)
    const { data, error } = await supabase.rpc('admin_logout', { p_sessions: ids })
    setBusy(false)
    if (error) return setToast('Could not log out: ' + error.message)
    setToast(`${data} device${data === 1 ? '' : 's'} logged out.`)
    load()
  }

  return (
    <>
      <div className="adm-head">
        <div>
          <h1>Logged-in devices</h1>
          <p className="adm-muted">Every phone and computer where the admin panel is logged in. A device you log out loses access immediately.</p>
        </div>
        <div className="adm-head-actions">
          <button className="adm-btn adm-btn-ghost" onClick={() => { setSessions(null); load() }}>Refresh</button>
          <button className="adm-btn adm-btn-dark" disabled={busy || !others.length}
            onClick={() => logout(others.map((s) => s.id), `all ${others.length} other device${others.length === 1 ? '' : 's'} (everyone except this one)`)}>
            <LogoutIcon size={16} /> Log out all other devices
          </button>
        </div>
      </div>

      {loadError && <p className="adm-error">{loadError}</p>}
      {sessions === null && <p className="adm-empty">Loading devices…</p>}

      {groups.map((g) => {
        const theirs = g.list.filter((s) => !s.current)
        const who = g.name || g.email
        return (
          <div key={g.user_id} className="adm-card adm-device-group">
            <div className="adm-device-head">
              <div>
                <strong>{who}</strong>{' '}
                {g.role === 'owner' ? <span className="adm-status-pill is-owner">★ Owner</span>
                  : g.role === 'staff' ? <span className={'adm-status-pill ' + (g.active ? '' : 'is-cancelled')}>{g.active ? 'Staff' : 'Staff · turned off'}</span>
                    : <span className="adm-status-pill is-alert">Not in team</span>}
                <span className="adm-muted adm-block">{g.email} · {g.list.length} device{g.list.length === 1 ? '' : 's'}</span>
              </div>
              {theirs.length > 1 && (
                <button className="adm-btn adm-btn-ghost adm-btn-sm" disabled={busy}
                  onClick={() => logout(theirs.map((s) => s.id), `all ${theirs.length} devices of ${who}`)}>
                  Log out all {g.role === 'owner' ? 'my other' : 'their'} devices
                </button>
              )}
            </div>
            {!g.role && (
              <p className="adm-warn">This account is not in your team, so it cannot see or change anything. You can still log it out.</p>
            )}
            <ul className="adm-devices">
              {g.list.map((s) => (
                <li key={s.id} className={s.current ? 'is-current' : ''}>
                  <span className="adm-device-icon" aria-hidden="true">{isPhone(s.user_agent) ? '📱' : '💻'}</span>
                  <div>
                    <strong>{deviceName(s.user_agent)}</strong>
                    {s.current && <span className="adm-status-pill is-delivered">This device</span>}
                    <span className="adm-muted adm-block">
                      Logged in {dateTime(s.created_at)} · Last active {timeAgo(s.last_active)}{s.ip ? ` · IP ${s.ip}` : ''}
                    </span>
                  </div>
                  {!s.current && (
                    <button className="adm-btn adm-btn-ghost adm-btn-sm" disabled={busy}
                      onClick={() => logout([s.id], `${who} on ${deviceName(s.user_agent)}`)}>
                      Log out
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </>
  )
}
