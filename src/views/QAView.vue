<template>
  <div class="qa-view">
    <div class="page-header">
      <div>
        <h2 class="page-title">{{ $t('qa.title') }}</h2>
        <p class="page-subtitle">{{ $t('qa.subtitle') }}</p>
      </div>
    </div>

    <div class="se-card qa-card">
      <el-collapse v-model="opened" class="qa-collapse">
        <el-collapse-item
          v-for="(item, index) in items"
          :key="index"
          :name="String(index)"
        >
          <template #title>
            <span class="qa-question">{{ $t(item.q) }}</span>
          </template>
          <p class="qa-answer">{{ $t(item.a) }}</p>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const opened = ref(['0'])

const items = [
  { q: 'qa.items.q1', a: 'qa.items.a1' },
  { q: 'qa.items.q2', a: 'qa.items.a2' },
  { q: 'qa.items.q3', a: 'qa.items.a3' },
]
</script>

<style scoped>
.qa-view {
  display: flex;
  flex-direction: column;
  gap: var(--se-gap-4);
}

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--se-gap-3);
}

.page-title {
  margin: 0;
  font-size: 20px;
  font-weight: 650;
  color: var(--se-text-1);
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 13px;
  color: var(--se-text-3);
}

.qa-card {
  padding: var(--se-gap-2) var(--se-gap-4) var(--se-gap-4);
}

.qa-collapse {
  border-top: none;
}

.qa-collapse :deep(.el-collapse-item__header) {
  height: auto;
  min-height: 48px;
  line-height: 1.4;
  padding: var(--se-gap-3) 0;
  font-size: 14px;
}

.qa-question {
  font-weight: 600;
  color: var(--se-text-1);
  padding-right: var(--se-gap-3);
}

.qa-answer {
  margin: 0;
  padding-bottom: var(--se-gap-3);
  font-size: 13px;
  line-height: 1.6;
  color: var(--se-text-2);
}
</style>
