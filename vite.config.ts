import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { allShareCards, sharePage } from './src/share'

const SITE = 'https://nailseong.github.io/saju/'

/** 결과별 공유 페이지를 dist/s/ 에 만든다 */
const sharePages = (): Plugin => ({
  name: 'share-pages',
  apply: 'build',
  generateBundle() {
    for (const c of allShareCards(new Date().getFullYear())) {
      this.emitFile({ type: 'asset', fileName: `s/${c.id}.html`, source: sharePage(c, SITE) })
    }
    // 없어진 맛의 옛 공유 링크는 첫 화면으로 보낸다
    this.emitFile({ type: 'asset', fileName: '404.html', source: `<!doctype html><meta charset="utf-8"><title>한컵사주</title><script>location.replace('/saju/')</script><a href="/saju/">한컵사주 열기</a>` })
  },
})

// GitHub Pages는 /saju/ 아래에서 서비스된다. 개발 서버는 그대로 루트를 쓴다
export default defineConfig(({ command, isPreview }) => ({ base: command === 'build' || isPreview ? '/saju/' : '/', plugins: [react(), sharePages()] }))
