<template>
  <div class="step-view">
    <div class="step-nav">
      <el-button text @click="$router.push('/')">
        <el-icon><ArrowLeft /></el-icon>
        {{ $t('batch.listTitle') }}
      </el-button>
    </div>
    <StepIndicator :active-step="1" />
    <Step1_SiteMonthSelect />
  </div>
</template>

<script setup lang="ts">
import { watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import StepIndicator from '@/components/StepIndicator.vue'
import Step1_SiteMonthSelect from '@/components/Step1_SiteMonthSelect.vue'

const router = useRouter()
const store = useBatchWorkflowStore()
const { step1Status, batchId } = storeToRefs(store)

// 每次进入新建批次页，清空上一次的批次数据
onMounted(() => {
  store.resetAll()
})

watch(step1Status, (val) => {
  if (val === 'success') {
    router.push(`/upload/${batchId.value}`)
  }
})
</script>
