<template>
  <div class="app-shell">
    <!-- 侧边导航 -->
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">SE</div>
        <div class="brand-text">
          <strong>{{ $t('app.brand') }}</strong>
          <span>{{ $t('app.brandSub') }}</span>
        </div>
      </div>

      <nav class="nav">
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: isActive(item.path) }"
          :title="$t(item.label)"
        >
          <el-icon :size="18"><component :is="item.icon" /></el-icon>
          <span class="nav-label">{{ $t(item.label) }}</span>
        </router-link>
      </nav>

      <div class="sidebar-footer">
        <LangSwitch />
      </div>
    </aside>

    <!-- 主区域 -->
    <div class="main">
      <header class="topbar">
        <div class="topbar-title">{{ pageTitle }}</div>
        <div class="topbar-right">
          <span v-if="batchId" class="batch-chip">{{ batchId }}</span>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="fade" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import LangSwitch from '@/components/LangSwitch.vue'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'

const route = useRoute()
const { t } = useI18n()
const store = useBatchWorkflowStore()
const { batchId } = storeToRefs(store)

const navItems = [
  { path: '/', label: 'nav.batches', icon: 'Grid' },
  { path: '/new', label: 'nav.newBatch', icon: 'Plus' },
  { path: '/qa', label: 'nav.qa', icon: 'ChatDotRound' },
]

const pageTitle = computed(() => {
  const key = route.meta.titleKey as string | undefined
  return key ? t(key) : t('app.brand')
})

function isActive(path: string): boolean {
  if (path === '/') return route.name === 'home'
  return route.path.startsWith(path)
}
</script>

<style scoped>
.app-shell {
  display: flex;
  min-height: 100vh;
  background: var(--se-bg-page);
}

/* ---------- 侧边导航 ---------- */
.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  z-index: 20;
  display: flex;
  flex-direction: column;
  width: var(--se-sidebar-w);
  background: var(--se-sidebar-bg);
  padding: var(--se-gap-4) var(--se-gap-3);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--se-gap-3);
  padding: var(--se-gap-2) var(--se-gap-2) var(--se-gap-5);
}

.brand-mark {
  display: grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--se-primary);
  color: #fff;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.02em;
}

.brand-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.brand-text strong {
  color: #fff;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
}

.brand-text span {
  color: var(--se-sidebar-text);
  font-size: 11px;
  white-space: nowrap;
}

.nav {
  display: flex;
  flex-direction: column;
  gap: var(--se-gap-1);
}

.nav-item {
  display: flex;
  align-items: center;
  gap: var(--se-gap-3);
  padding: 10px 12px;
  border-radius: var(--se-radius-sm);
  color: var(--se-sidebar-text);
  font-size: 14px;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.nav-item:hover {
  background: var(--se-sidebar-hover);
  color: var(--se-sidebar-text-active);
}

.nav-item.active {
  background: var(--se-sidebar-active);
  color: var(--se-sidebar-text-active);
  font-weight: 600;
  box-shadow: inset 2px 0 0 var(--se-primary);
}

.nav-label {
  white-space: nowrap;
}

.sidebar-footer {
  margin-top: auto;
  padding-top: var(--se-gap-4);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

/* 语言切换在深色侧栏下的配色 */
.sidebar-footer :deep(.el-radio-button__inner) {
  background: transparent;
  border-color: #334155;
  color: var(--se-sidebar-text);
  box-shadow: none;
}

.sidebar-footer :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background: var(--se-primary);
  border-color: var(--se-primary);
  color: #fff;
}

/* ---------- 主区域 ---------- */
.main {
  flex: 1;
  min-width: 0;
  margin-left: var(--se-sidebar-w);
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--se-topbar-h);
  padding: 0 var(--se-gap-5);
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--se-border);
}

.topbar-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--se-text-1);
}

.batch-chip {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--se-primary-weak);
  color: var(--se-primary);
  font-family: var(--se-mono);
  font-size: 12px;
}

.content {
  max-width: var(--se-content-max);
  margin: 0 auto;
  padding: var(--se-gap-5);
}

/* ---------- 窄屏：收成图标条 ---------- */
@media (max-width: 900px) {
  .sidebar {
    width: var(--se-sidebar-w-collapsed);
    padding: var(--se-gap-4) var(--se-gap-2);
  }

  .brand-text,
  .nav-label {
    display: none;
  }

  .nav-item {
    justify-content: center;
  }

  .main {
    margin-left: var(--se-sidebar-w-collapsed);
  }

  .content {
    padding: var(--se-gap-4) var(--se-gap-3);
  }
}
</style>
