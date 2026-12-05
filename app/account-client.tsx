'use client'
import { useState } from 'react'
import type { Account } from './storage'

export function AccountForm({ account, onChange }: { account: Account | null; onChange: (account: Account | null) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [issue, setIssue] = useState('')
  const [busy, setBusy] = useState(false)

  async function send(body: Record<string, string>) {
    setIssue('')
    setBusy(true)
    try {
      const response = await fetch('/api/account', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      onChange(result.account)
    } catch (error) { setIssue(error instanceof Error ? error.message : 'Could not reach S-DART.') }
    finally { setBusy(false) }
  }

  if (account) return <div className="account-signed"><p>Signed in as <strong>{account.name}</strong> {account.username === '@esp32-lab' ? ' · Shared workspace' : ' (@' + account.username + ')'}.</p>
    <button className="outline" disabled={busy} onClick={() => send({ action: 'logout' })}>{account.username === '@esp32-lab' ? 'Leave shared lab' : 'Sign out'}</button>
    {issue && <p role="alert">{issue}</p>}
  </div>
  return <form className="account-form" onSubmit={event => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void send({ action: mode, username: String(data.get('username')), password: String(data.get('password')), name: String(data.get('name') || '') })
  }}>
    {mode === 'register' && <label>Display name<input name="name" required maxLength={40} autoComplete="nickname"/></label>}
    <label>Username<input name="username" required minLength={3} maxLength={32} autoComplete="username" autoCapitalize="none" /></label>
    <label>Password<input type="password" name="password" required minLength={10} maxLength={128} autoComplete={mode === 'login' ? 'current-password' : 'new-password'}/></label>
    {issue && <p role="alert">{issue}</p>}
    <button className="primary" disabled={busy}>{mode === 'login' ? 'Sign in' : 'Create account'}</button>
    <button type="button" className="outline" disabled={busy} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setIssue('') }}>
      {mode === 'login' ? 'Create an account' : 'Back to sign in'}
    </button>
  </form>
}
