<template>
  <div class="step-view">
    <div class="step-nav">
      <el-button text @click="$router.push('/')">
        <el-icon><ArrowLeft /></el-icon>
        {{ $t('batch.listTitle') }}
      </el-button>
    </div>
    <StepIndicator :active-step="3" />
    <Step3_ProcessTrigger />
  </div>
</template>

<script setup lang="ts">
import { watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { getBatchDetail } from '@/services/api'
import StepIndicator from '@/components/StepIndicator.vue'
import Step3_ProcessTrigger from '@/components/Step3_ProcessTrigger.vue'

const router = useRouter()
const route = useRoute()
const store = useBatchWorkflowStore()
const { step3Status } = storeToRefs(store)

const batchId = route.params.batchId as string

// 从 API 恢复批次状态（支持直接访问 URL 或刷新）
onMounted(async () => {
  if (!store.batchInfo || store.batchInfo.batchId !== batchId) {
    try {
      const { batch, tasks } = await getBatchDetail(batchId)
      store.setStep1Success(batch)
      if (tasks.length > 0) {
        store.setStep2Success(
          tasks.map((t) => ({
            fileName: t.originalFileName,
            taskId: t.taskId,
            status: t.status === 'DUPLICATE' ? 'DUPLICATE' : 'FILE_UPLOADED',
            duplicateOf: t.sourceTaskId || '',
          }))
        )
      }
      // 如果批次正在处理中，恢复 Step3 状态
      if (batch.status === 'PROCESSING') {
        store.setStep3Loading()
        store.updateTasks(tasks)
        // 启动轮询以跟踪进度
        startPollingForRestore()
      }
    } catch (e: any) {
      store.setStep1Error(e?.response?.data?.error || e?.message || String(e))
    }
  }
})

function startPollingForRestore() {
  const timer = setInterval(async () => {
    try {
      const { batch, tasks: taskList } = await getBatchDetail(batchId)
      store.batchInfo = batch
      store.updateTasks(taskList)

      if (batch.status === 'COMPLETED' || batch.status === 'PARTIAL') {
        store.setStep3Success()
        router.push(`/review/${batchId}`)
      } else if (batch.status === 'FAILED') {
        store.setStep3Error('All tasks failed')
      }
    } catch (e: any) {
      store.setStep3Error(e?.response?.data?.error || e?.message || String(e))
    }
  }, 3000)

  store.setPollingTimer(timer)
}

// Step3 完成后跳转到结果页
watch(step3Status, (val) => {
  if (val === 'success') {
    router.push(`/review/${batchId}`)
  }
})
</script>
