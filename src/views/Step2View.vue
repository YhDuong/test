<template>
  <div class="step-view">
    <div class="step-nav">
      <el-button text @click="$router.push('/')">
        <el-icon><ArrowLeft /></el-icon>
        {{ $t('batch.listTitle') }}
      </el-button>
    </div>
    <StepIndicator :active-step="2" />
    <Step2_FileUpload />
  </div>
</template>

<script setup lang="ts">
import { watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { getBatchDetail } from '@/services/api'
import StepIndicator from '@/components/StepIndicator.vue'
import Step2_FileUpload from '@/components/Step2_FileUpload.vue'

const router = useRouter()
const route = useRoute()
const store = useBatchWorkflowStore()
const { step2Status } = storeToRefs(store)

const batchId = route.params.batchId as string

// 从 API 恢复批次状态（支持直接访问 URL 或刷新）
onMounted(async () => {
  if (!store.batchInfo || store.batchInfo.batchId !== batchId) {
    try {
      const { batch, tasks } = await getBatchDetail(batchId)
      store.setStep1Success(batch)
      // 如果已有上传文件，恢复 Step2 状态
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
    } catch (e: any) {
      store.setStep1Error(e?.response?.data?.error || e?.message || String(e))
    }
  }
})

// Step2 完成后跳转到处理页
watch(step2Status, (val) => {
  if (val === 'success') {
    router.push(`/process/${batchId}`)
  }
})
</script>
