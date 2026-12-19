<template>
  <div class="result-view">
    <!-- 批次概览 -->
    <header v-if="batch" class="batch-header se-card">
      <div class="batch-main">
        <h2 class="batch-title">{{ batch.name || batch.batchId }}</h2>
        <div class="batch-chips">
          <span class="chip mono">{{ batch.batchId }}</span>
          <span class="chip">{{ siteName }}</span>
          <span class="chip">{{ batch.reportMonth }}</span>
          <AppStatusTag :status="batch.status" />
        </div>
      </div>
      <div class="batch-actions">
        <el-button @click="$router.push('/')">{{ $t('batch.listTitle') }}</el-button>
        <el-button type="primary" @click="handleStartNew">{{ $t('batch.newBatch') }}</el-button>
      </div>
    </header>

    <!-- 加载中 -->
    <div v-if="loading" class="se-card loading-card">
      <el-skeleton :rows="8" animated />
    </div>

    <!-- 错误 -->
    <div v-else-if="error" class="se-card">
      <el-result icon="error" :title="$t('common.loadFailed')" :sub-title="error">
        <template #extra>
          <el-button type="primary" @click="$router.push('/')">{{ $t('batch.listTitle') }}</el-button>
        </template>
      </el-result>
    </div>

    <!-- 结果内容 -->
    <template v-else-if="reviewData">
      <Step4_ResultPreview />
      <Step5_EnablonEntry />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import AppStatusTag from '@/components/AppStatusTag.vue'
import Step4_ResultPreview from '@/components/Step4_ResultPreview.vue'
import Step5_EnablonEntry from '@/components/Step5_EnablonEntry.vue'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { getBatchDetail, getBatchReview } from '@/services/api'
import { getSiteByCode } from '@/config/sites'

const router = useRouter()
const route = useRoute()
const store = useBatchWorkflowStore()
const { reviewData, batchInfo, selectedSite } = storeToRefs(store)

const batchId = route.params.batchId as string
const loading = ref(false)
const error = ref('')

const batch = computed(() => (batchInfo.value?.batchId === batchId ? batchInfo.value : null))

const siteName = computed(() => {
  const code = batch.value?.site ?? selectedSite.value
  if (!code) return '—'
  const site = getSiteByCode(code)
  return site ? site.siteName : code
})

onMounted(async () => {
  // 优先使用 Store 中缓存的数据
  if (store.reviewData && store.batchInfo?.batchId === batchId) {
    store.setStep4Success(store.reviewData)
    return
  }

  // 从 API 加载（同时回填 batchInfo：Step5 依赖它取 batchId 创建 RPA 任务）
  loading.value = true
  try {
    const [detail, data] = await Promise.all([
      getBatchDetail(batchId),
      getBatchReview(batchId),
    ])
    store.restoreBatchInfo(detail.batch)
    store.setStep4Success(data)
  } catch (e: any) {
    error.value = e?.response?.data?.error || e?.message || String(e)
  } finally {
    loading.value = false
  }
})

function handleStartNew() {
  store.resetAll()
  router.push('/new')
}
</script>

<style scoped>
.result-view {
  display: flex;
  flex-direction: column;
  gap: var(--se-gap-4);
}

.batch-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--se-gap-4);
  padding: var(--se-gap-4) var(--se-gap-5);
  flex-wrap: wrap;
}

.batch-title {
  font-size: 18px;
  font-weight: 650;
  color: var(--se-text-1);
  margin-bottom: var(--se-gap-2);
}

.batch-chips {
  display: flex;
  align-items: center;
  gap: var(--se-gap-2);
  flex-wrap: wrap;
}

.chip {
  padding: 2px 10px;
  border-radius: 999px;
  background: var(--se-bg-subtle);
  border: 1px solid var(--se-border);
  font-size: 12px;
  color: var(--se-text-2);
}

.batch-actions {
  display: flex;
  gap: var(--se-gap-2);
}

.loading-card {
  padding: var(--se-gap-5);
}
</style>
