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
    // 없어진 공유 링크는 첫 화면으로, 궁합 링크는 # 뒤 코드를 살려 궁합 화면으로 보낸다
    this.emitFile({ type: 'asset', fileName: '404.html', source: `<!doctype html><meta charset="utf-8"><title>한컵사주</title><script>var m=/\\/s\\/(match|lover)-/.exec(location.pathname),h=location.hash.slice(1);location.replace('/saju/'+(m&&h?'#'+m[1]+'/'+h:''))</script><a href="/saju/">한컵사주 열기</a>` })
  },
})

// GitHub Pages는 /saju/ 아래에서 서비스된다. 개발 서버는 그대로 루트를 쓴다
export default defineConfig(({ command, isPreview }) => ({ base: command === 'build' || isPreview ? '/saju/' : '/', plugins: [react(), sharePages()], build: { rolldownOptions: { input: ['index.html', 'admin.html'] } } }))
