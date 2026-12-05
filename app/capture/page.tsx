'use client'
import { CaptureControls } from '../capture-controls'
import { useEffect, useState } from 'react'
import { AccountForm } from '../account-client'
import type { Account } from '../storage'

export default function Capture() {
  const [account, setAccount] = useState<Account | null>(null)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => {
    fetch('/api/account').then(response => response.json()).then(result => setAccount(result.account))
      .catch(() => setMessage('Could not reach S-DART. Refresh to try again.')).finally(() => setReady(true))
  }, [])
  return <main className="capture-page">
    <a className="wordmark" href="/">S-DART<span className="period">.</span></a>
    <h1>Send a material photo</h1>
    <p>Sign in with the account you use in Design Lab. Photos go to your private inbox.</p>
    {ready ? <>
      {account && <CaptureControls/>}
      {message && <p role="status">{message}</p>}
      <AccountForm account={account} onChange={setAccount}/>
    </> : <p role="status">Opening capture…</p>}
  </main>
}
