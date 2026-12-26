import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/jua/index.css'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './style.css'
import { App } from './ui/App'

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
