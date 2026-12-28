import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/outfit/latin-900.css'
import App from './App.tsx'
import type { WatchVersion } from './components/UpdateNotice'
import './index.css'
import { watchAppVersion } from './pwa/appVersion'

const watchVersion: WatchVersion | undefined = import.meta.env.PROD && 'serviceWorker' in navigator
  ? (onChange) => watchAppVersion(navigator.serviceWorker, onChange)
  : undefined

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App watchVersion={watchVersion} />
  </StrictMode>,
)
