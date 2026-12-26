import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages는 /saju/ 아래에서 서비스된다. 개발 서버는 그대로 루트를 쓴다
export default defineConfig(({ command }) => ({ base: command === 'build' ? '/saju/' : '/', plugins: [react()] }))
