import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './fonts/fonts.css'
import './style.css'
import { startLog } from './log'
import { App, loadPage } from './ui/App'

startLog()
const root = document.getElementById('root')!
root.replaceChildren() // 빌드할 때 미리 그려 둔 메뉴(vite.config.ts)를 진짜 화면으로 바꾼다
root.onclick = null
createRoot(root).render(<StrictMode><App /></StrictMode>)
const { early } = window as { early?: number }
if (early !== undefined) root.querySelectorAll('button')[early]?.click()

// 결과 화면의 코드와 나머지 글자의 글꼴은 첫 화면이 다 뜬 뒤에 미리 받아 둔다
const loadFonts = () => setTimeout(() => { void loadPage().catch(() => {}); document.fonts?.forEach((f) => { void f.load().catch(() => {}) }) }, 300)
if (document.readyState === 'complete') loadFonts()
else addEventListener('load', loadFonts)
