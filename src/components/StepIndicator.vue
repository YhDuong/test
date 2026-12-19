<template>
  <div class="step-indicator">
    <el-steps :active="activeIndex" align-center finish-status="success">
      <el-step
        v-for="(step, idx) in steps"
        :key="idx"
        :title="step.title"
        :status="stepIconStatus(idx)"
      >
        <template #description>
          <span v-if="stepStatus(idx) === 'success'" class="step-desc success">
            {{ stepDesc(idx) }}
          </span>
          <span v-else-if="stepStatus(idx) === 'failed'" class="step-desc error">
            {{ stepError(idx) }}
          </span>
          <span v-else-if="stepStatus(idx) === 'loading'" class="step-desc loading">
            {{ $t('status.loading') }}
          </span>
        </template>
      </el-step>
    </el-steps>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { getSiteByCode } from '@/config/sites'

const props = defineProps<{
  activeStep: number
}>()

const { t } = useI18n()
const store = useBatchWorkflowStore()
const {
  step1Status, step2Status, step3Status, step4Status, step5Status,
  selectedSite, selectedMonth, batchInfo,
  uploadedFiles, step1Error, step2Error, step3Error, step4Error, step5Error,
} = storeToRefs(store)

const steps = computed(() => [
  { title: t('steps.step1') },
  { title: t('steps.step2') },
  { title: t('steps.step3') },
  { title: t('steps.step4') },
  { title: t('steps.step5') },
])

const activeIndex = computed(() => props.activeStep - 1)

const statusMap = computed(() => [
  step1Status.value,
  step2Status.value,
  step3Status.value,
  step4Status.value,
  step5Status.value,
])

function stepStatus(idx: number) {
  return statusMap.value[idx]
}

function stepIconStatus(idx: number): 'wait' | 'process' | 'success' | 'error' {
  const s = statusMap.value[idx]
  if (s === 'success') return 'success'
  if (s === 'failed') return 'error'
  if (s === 'loading') return 'process'
  return 'wait'
}

const errorMap = computed(() => [
  step1Error.value,
  step2Error.value,
  step3Error.value,
  step4Error.value,
  step5Error.value,
])

function stepError(idx: number) {
  return errorMap.value[idx] || ''
}

function stepDesc(idx: number): string {
  switch (idx) {
    case 0:
      if (selectedSite.value && selectedMonth.value) {
        const site = getSiteByCode(selectedSite.value)
        return `${site?.siteName ?? selectedSite.value} | ${selectedMonth.value}`
      }
      return ''
    case 1:
      return `${uploadedFiles.value.length} ${t('step2.uploadedFiles')}`
    case 2:
      return batchInfo.value?.status === 'COMPLETED' ? t('step3.allCompleted') : ''
    case 3:
      return ''
    default:
      return ''
  }
}
</script>

<style scoped>
.step-indicator {
  margin-bottom: var(--se-gap-5);
  padding: var(--se-gap-4) var(--se-gap-5);
  background: var(--se-bg-card);
  border: 1px solid var(--se-border);
  border-radius: var(--se-radius-lg);
  box-shadow: var(--se-shadow-1);
}

.step-desc {
  font-size: 12px;
  margin-top: 4px;
  display: block;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.step-desc.success { color: var(--se-success); }
.step-desc.error { color: var(--se-danger); }
.step-desc.loading { color: var(--se-warning); }

@media (max-width: 900px) {
  .step-indicator {
    display: none;
  }
}
</style>
