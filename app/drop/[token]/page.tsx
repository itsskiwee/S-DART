import { activeDrop } from '../../photo-drop'

export const dynamic = 'force-dynamic'

const messages: Record<string, string> = {
  sent: 'Photo sent. It will appear in the laptop’s Phone photo inbox.',
  empty: 'Choose a photo before sending.',
  large: 'That photo is too large. Choose a photo under 18 MB.',
  format: 'Could not open that image. Try a JPEG or PNG from your library.',
}

export default async function DropPage({ params, searchParams }: {
  params: Promise<{ token: string }>; searchParams: Promise<{ status?: string }>
}) {
  const { token } = await params
  const { status } = await searchParams
  const open = activeDrop(token)
  const action = '/api/drop/' + token
  const message = status && Object.hasOwn(messages, status) ? messages[status] : undefined
  return <main className="capture-page photo-drop-page">
    <header className="drop-masthead">
      <span className="wordmark">S-DART<span className="period">.</span></span>
      <h1>Photo Drop</h1>
      {open && <p>Send a material photo straight to Design Lab.</p>}
    </header>
    {message && <p className="drop-feedback" role={status === 'sent' ? 'status' : 'alert'}>{message}</p>}
    {open ? <>
      <form method="post" encType="multipart/form-data" action={action} className="drop-form">
        <label>Use camera<input name="photo" type="file" accept="image/*" capture="environment" required /></label>
        <button className="primary">Send camera photo</button>
      </form>
      <form method="post" encType="multipart/form-data" action={action} className="drop-form">
        <label>Choose from library<input name="photo" type="file" accept="image/*" required /></label>
        <button className="outline">Send library photo</button>
      </form>
      <p className="drop-camera-help">If the picker won’t open the camera, take the picture with your phone’s Camera app and choose it from your library here.</p>
    </> : <p>This Photo Drop is closed. Open a new one in Design Lab on the laptop.</p>}
  </main>
}
