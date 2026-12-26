import { createServer, defineConfig, type Plugin } from 'vite'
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

// 화면은 React와 쓰는 법이 같고 훨씬 가벼운 Preact로 돌린다
const alias = { 'react-dom/client': 'preact/compat/client', 'react-dom': 'preact/compat', 'react/jsx-runtime': 'preact/jsx-runtime', 'react/jsx-dev-runtime': 'preact/jsx-runtime', react: 'preact/compat' }

/** 스크립트가 오기 전에도 보이도록 메뉴 화면을 HTML로 미리 그린다 */
async function drawMenu(): Promise<string> {
  const vite = await createServer({ configFile: false, resolve: { alias }, ssr: { noExternal: [/preact/] }, server: { middlewareMode: true, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom', logLevel: 'error' })
  try {
    Object.assign(globalThis, { location: { hostname: '', hash: '' } })
    const [{ h }, { renderToStaticMarkup }, { Menu }, { fortuneYear }, { todayInSeoul }] = await Promise.all([
      vite.ssrLoadModule('preact'), vite.ssrLoadModule('preact-render-to-string'), vite.ssrLoadModule('/src/ui/Home.tsx'), vite.ssrLoadModule('/src/engine/fortune.ts'), vite.ssrLoadModule('/src/engine/calendar.ts'),
    ])
    return renderToStaticMarkup(h(Menu, { saved: null, year: fortuneYear(todayInSeoul()), onPick() {}, onForget() {} }))
  } finally {
    Reflect.deleteProperty(globalThis, 'location')
    await vite.close()
  }
}
/** 메뉴가 아닌 화면이거나 생일이 저장돼 있으면 미리 그린 메뉴를 치운다. 스크립트보다 먼저 누른 버튼은 기억해 둔다 */
const HIDE = `try{var s=localStorage.getItem('hancup.birth')}catch(e){}if(location.hash.length>1||s)document.documentElement.className='other'`
const EARLY = `var r=document.getElementById('root'),d=document.documentElement;if(d.className){r.textContent='';d.className=''}else r.onclick=function(e){var b=e.target.closest('button');if(b)window.early=[].indexOf.call(r.querySelectorAll('button'),b)}`

/** 첫 화면을 빨리 그리도록 CSS와 메뉴를 HTML에 바로 넣는다. 글꼴을 preload하면 스크립트가 밀려 궁합 링크가 늦게 떠서 쓰지 않는다 */
const fastStart = (): Plugin => ({
  name: 'fast-start',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    async handler(html, { bundle, path }) {
      const inlined = html.replace(/<link rel="stylesheet"[^>]*href="\/saju\/([^"]+)">/g, (_, name: string) => {
        const file = bundle![name]
        return `<style>${file.type === 'asset' ? file.source : ''}</style>`
      })
      if (!path.endsWith('index.html')) return inlined
      const menu = await drawMenu()
      return inlined.replace('</head>', () => `<style>.other #root{display:none}</style><script>${HIDE}</script></head>`).replace('<div id="root"></div>', () => `<div id="root">${menu}</div>\n    <script>${EARLY}</script>`)
    },
  },
})

// GitHub Pages는 /saju/ 아래에서 서비스된다. 개발 서버는 그대로 루트를 쓴다
export default defineConfig(({ command, isPreview }) => ({ base: command === 'build' || isPreview ? '/saju/' : '/', resolve: { alias }, plugins: [sharePages(), fastStart()], build: { rolldownOptions: { input: ['index.html', 'admin.html'] } } }))
