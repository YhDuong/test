/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** API 基础地址（含 /api 前缀），由 .env.development / .env.test / .env.production 注入 */
  readonly VITE_API_BASE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

declare module 'element-plus/dist/locale/zh-cn.mjs'
declare module 'element-plus/dist/locale/en.mjs'

/**
 * pywebview JS 桥（SmartEvidence 桌面客户端注入，见 rpa-client/app/main.py）。
 * 普通浏览器中不存在 → 前端按「浏览器模式」降级。
 */
interface PywebviewApi {
  run_rpa(taskId: string, token: string): Promise<{ status: string; task?: string }>
  get_version(): Promise<{ shell: string; server: string }>
  open_log_dir(): Promise<void>
}

interface Window {
  pywebview?: { api?: PywebviewApi } & Record<string, unknown>
}
