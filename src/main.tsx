import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jua/index.css'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './style.css'
import { startLog } from './log'
import { App } from './ui/App'

startLog()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
