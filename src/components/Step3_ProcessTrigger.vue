<template>
  <AppStepCard
    :step="3"
    title-key="step3.title"
    :status="step3Status"
    :disabled="!isEnabled && step3Status !== 'loading' && step3Status !== 'success'"
    :error="step3Status === 'failed' ? step3Error : ''"
  >
    <div v-if="isEnabled || step3Status === 'loading'" class="process-section">
      <el-button
        type="primary"
        :loading="step3Status === 'loading'"
        :disabled="!isEnabled || step3Status === 'loading'"
        @click="handleStartProcess"
      >
        {{ step3Status === 'loading' ? $t('step3.processing') : $t('step3.btnStart') }}
      </el-button>
      <span v-if="step3Status === 'loading'" class="process-hint">{{ $t('step3.waitingHint') }}</span>
    </div>

    <div v-if="step3Status === 'loading' || step3Status === 'success'" class="progress-panel">
      <div class="progress-header">
        <span class="progress-label">{{ $t('step3.progressLabel') }}</span>
        <span class="progress-count">
          {{ batchInfo?.completedCount ?? 0 }} / {{ batchInfo?.taskCount ?? 0 }}
        </span>
      </div>
      <el-progress
        :percentage="progressPercent"
        :status="progressStatus"
        :stroke-width="12"
        :show-text="false"
      />
      <div class="progress-footer">
        <AppStatusTag :status="batchInfo?.status ?? 'PROCESSING'" />
        <span class="progress-percent">{{ progressPercent }}%</span>
      </div>
    </div>

    <div v-if="tasks.length > 0" class="task-section">
      <div class="task-header">
        <span class="section-title">{{ $t('step3.taskList') }}</span>
        <span class="count-badge">{{ tasks.length }}</span>
      </div>
      <el-table :data="tasks" size="small" stripe>
        <el-table-column prop="originalFileName" :label="$t('step2.fileName')" min-width="260" show-overflow-tooltip />
        <el-table-column :label="$t('step2.taskId')" width="140">
          <template #default="{ row }">
            <span class="mono">{{ row.taskId }}</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('step2.status')" width="130">
          <template #default="{ row }">
            <AppStatusTag :status="row.status" />
          </template>
        </el-table-column>
      </el-table>
    </div>
  </AppStepCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import AppStepCard from '@/components/AppStepCard.vue'
import AppStatusTag from '@/components/AppStatusTag.vue'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { triggerProcess, getBatchDetail } from '@/services/api'

const store = useBatchWorkflowStore()
const {
  step2Status, step3Status, tasks, batchInfo, batchId, step3Error,
} = storeToRefs(store)
const {
  setStep3Loading, updateTasks, setStep3Success, setStep3Error,
  setPollingTimer, clearPolling,
} = store

const isEnabled = computed(() =>
  step2Status.value === 'success' && (step3Status.value === 'idle' || step3Status.value === 'failed')
)

const progressPercent = computed(() => {
  if (!batchInfo.value || batchInfo.value.taskCount === 0) return 0
  return Math.round(
    ((batchInfo.value.completedCount + batchInfo.value.failedCount) / batchInfo.value.taskCount) * 100,
  )
})

const progressStatus = computed(() => {
  if (batchInfo.value?.status === 'COMPLETED') return 'success'
  if (batchInfo.value?.status === 'FAILED') return 'exception'
  if (batchInfo.value?.status === 'PARTIAL') {
    return batchInfo.value.failedCount > batchInfo.value.completedCount ? 'exception' : 'success'
  }
  return ''
})

async function handleStartProcess() {
  try {
    setStep3Loading()
    await triggerProcess(batchId.value)
    startPolling()
  } catch (e: any) {
    setStep3Error(e?.response?.data?.error || e?.message || String(e))
  }
}

function startPolling() {
  const timer = setInterval(async () => {
    try {
      const { batch, tasks: taskList } = await getBatchDetail(batchId.value)
      batchInfo.value = batch
      updateTasks(taskList)

      if (batch.status === 'COMPLETED' || batch.status === 'PARTIAL' || batch.status === 'FAILED') {
        if (batch.status === 'COMPLETED' || batch.status === 'PARTIAL') {
          setStep3Success()
        } else {
          setStep3Error('All tasks failed')
        }
      }
    } catch (e: any) {
      setStep3Error(e?.response?.data?.error || e?.message || String(e))
    }
  }, 3000)

  setPollingTimer(timer)
}
</script>

<style scoped>
.process-section {
  display: flex;
  align-items: center;
  gap: var(--se-gap-4);
  flex-wrap: wrap;
  margin-bottom: var(--se-gap-4);
}

.process-hint {
  font-size: 12px;
  color: var(--se-text-3);
}

.progress-panel {
  padding: var(--se-gap-4);
  border-radius: var(--se-radius);
  background: var(--se-bg-subtle);
  border: 1px solid var(--se-border);
  margin-bottom: var(--se-gap-4);
}

.progress-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: var(--se-gap-2);
  font-size: 13px;
  color: var(--se-text-3);
}

.progress-count {
  font-weight: 600;
  color: var(--se-text-1);
  font-variant-numeric: tabular-nums;
}

.progress-footer {
  display: flex;
  align-items: center;
  gap: var(--se-gap-3);
  margin-top: var(--se-gap-3);
}

.progress-percent {
  font-size: 13px;
  font-weight: 600;
  color: var(--se-text-2);
  font-variant-numeric: tabular-nums;
}

.task-section {
  margin-top: var(--se-gap-3);
}

.task-header {
  display: flex;
  align-items: center;
  gap: var(--se-gap-2);
  margin-bottom: var(--se-gap-2);
}

.task-header .section-title {
  margin-bottom: 0;
}

.count-badge {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--se-primary-weak);
  color: var(--se-primary);
  font-size: 12px;
  font-weight: 600;
}
</style>
