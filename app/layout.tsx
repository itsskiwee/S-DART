import type { Metadata } from 'next'
import '@fontsource/barlow-condensed/700.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import 'tldraw/tldraw.css'
import './style.css'

export const metadata: Metadata = { title: 'S-DART · Reinvent your city', description: 'A circular engineering workbench for students and communities.' }
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>
}
