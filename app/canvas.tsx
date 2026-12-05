'use client'
import { AssetRecordType, createShapeId, Tldraw, type Editor } from 'tldraw'

export async function placePhoto(editor: Editor, source: string, file: File) {
  const image = new Image()
  image.src = source
  await image.decode()
  const scale = Math.min(1, 580 / Math.max(image.width, image.height))
  const w = image.width * scale
  const h = image.height * scale
  const id = AssetRecordType.createId()
  const center = editor.getViewportPageBounds().center
  editor.createAssets([{ id, typeName: 'asset', type: 'image', props: { name: file.name, src: source, w, h, mimeType: file.type, isAnimated: false }, meta: {} }])
  editor.createShape({ id: createShapeId(), type: 'image', x: center.x - w / 2, y: center.y - h / 2, props: { assetId: id, w, h } })
  editor.zoomToFit()
}

export default function Canvas({ mission, onMount }: { mission: string; onMount: (editor: Editor) => void }) {
  return <div className="canvas"><Tldraw key={mission} persistenceKey={'sdart-canvas-' + mission} licenseKey={process.env.NEXT_PUBLIC_TLDRAW_LICENSE_KEY} onMount={onMount} /></div>
}
