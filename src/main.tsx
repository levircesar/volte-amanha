import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { initAudio } from './audio/index.ts'
import * as engine from './game/engine.ts'
engine.load(); initAudio()
if (import.meta.env.DEV) (window as any).__jogo = engine
createRoot(document.getElementById('root')!).render(<App />)
