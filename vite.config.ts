import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { validateAllContent } from './src/content/validate'
import { packLocalServer } from './scripts/packLocalServer'

// 잘못된 JSON이 배포되면 학습자 화면이 깨지므로, 브라우저가 아니라 빌드에서 막는다.
function contentCheck(): Plugin {
  return {
    name: 'content-check',
    buildStart() {
      validateAllContent()
    },
  }
}

// SharedArrayBuffer가 있어야 음성 인식이 여러 CPU 코어를 쓴다. credentialless는 모델 파일 다운로드를 막지 않는다.
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'credentialless',
}

export default defineConfig(({ mode }) => {
  const forLocalServer = mode === 'localapp'
  if (mode === 'production') packLocalServer()
  return {
    base: forLocalServer ? '/app/' : '/',
    build: forLocalServer
      ? { outDir: 'local-server/app', emptyOutDir: true, chunkSizeWarningLimit: 1200 }
      : { chunkSizeWarningLimit: 1200 },
    // transformers.js가 쓰는 것과 똑같은 버전의 실행 파일을 사이트에서 직접 제공한다.
    resolve: { alias: { '#ort': fileURLToPath(new URL('./node_modules/@huggingface/transformers/dist', import.meta.url)) } },
    server: { headers: isolation },
    preview: { headers: isolation },
    worker: { format: 'es' as const },
    optimizeDeps: { exclude: ['@huggingface/transformers', 'kokoro-js'] },
    plugins: [
      contentCheck(),
      react(),
      tailwindcss(),
      VitePWA({
        disable: forLocalServer,
        registerType: 'autoUpdate',
        includeAssets: ['favicon.png', 'apple-touch-icon.png', 'logo.webp'],
        manifest: {
          name: 'AI라는 날개: 영어 실력 향상 프로젝트',
          short_name: 'AI라는 날개',
          description: '내가 말하고, 고치고, 다시 말하는 영어 말하기 연습실',
          lang: 'ko',
          theme_color: '#FBF6E9',
          background_color: '#FBF6E9',
          display: 'standalone',
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,png,webp}'],
          // 글꼴 조각과 AI 실행 파일은 커서 미리 받지 않고, 실제로 쓸 때 저장한다.
          globIgnores: ['downloads/**', '**/ort-*', '**/worker-*'],
          navigateFallbackDenylist: [/^\/downloads\//],
          runtimeCaching: [
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin && /(\.(woff2|wasm|mjs)|\/worker-[^/]+\.js)$/.test(url.pathname),
              handler: 'CacheFirst',
              options: { cacheName: 'fonts-and-runtime', expiration: { maxEntries: 120 } },
            },
          ],
        },
      }),
    ],
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  }
})
