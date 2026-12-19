import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

import App from './App.vue'
import router from './router'
import i18n from './i18n'
import './styles/global.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(i18n)

// Dynamically set Element Plus locale
const savedLocale = localStorage.getItem('app-locale') || 'zh-CN'
async function setupElementPlusLocale() {
  if (savedLocale === 'en') {
    const enLocale = await import('element-plus/dist/locale/en.mjs')
    app.use(ElementPlus, { locale: enLocale.default })
  } else {
    const zhLocale = await import('element-plus/dist/locale/zh-cn.mjs')
    app.use(ElementPlus, { locale: zhLocale.default })
  }
}

// Register all Element Plus icons
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

setupElementPlusLocale().then(() => {
  app.mount('#app')
})
