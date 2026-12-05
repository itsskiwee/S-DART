export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { announceLab } = await import('./app/lab-room')
  const refresh = () => { void announceLab().catch(() => {}) }
  refresh()
  setInterval(refresh, 5000).unref()
}
