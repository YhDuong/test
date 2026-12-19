import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import { mockApiPlugin } from './mock/vite-plugin-mock-api'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const useMock = env.VITE_USE_MOCK === 'true'

  return {
    plugins: [vue(), mockApiPlugin(useMock)],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    server: {
      host: true, // 监听 0.0.0.0 —— 允许局域网机器通过本机 IP:5173 访问
      port: 5173,
      // Mock 开启时由中间件直接响应 /api，不再转发到真实后端
      proxy: useMock
        ? undefined
        : {
            '/api': {
              target: 'http://localhost:9999',
              changeOrigin: true,
              proxyTimeout: 600_000,
              timeout: 600_000,
            },
          },
    },
  }
})
