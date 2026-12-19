import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { BatchInfo, UploadedFileItem, TaskInfo, ReviewData } from '@/services/api'

export type StepStatus = 'idle' | 'loading' | 'success' | 'failed'

export const useBatchWorkflowStore = defineStore('batchWorkflow', () => {
  // ── Step 1: 选择站点月份 ──
  const step1Status = ref<StepStatus>('idle')
  const selectedSite = ref('')
  const selectedMonth = ref('')
  const batchInfo = ref<BatchInfo | null>(null)
  const step1Error = ref('')

  // ── Step 2: 批量上传 ──
  const step2Status = ref<StepStatus>('idle')
  const uploadedFiles = ref<UploadedFileItem[]>([])
  const step2Error = ref('')

  // ── Step 3: 触发分析 ──
  const step3Status = ref<StepStatus>('idle')
  const tasks = ref<TaskInfo[]>([])
  const pollingTimer = ref<ReturnType<typeof setInterval> | null>(null)
  const step3Error = ref('')

  // ── Step 4: 结果预览 ──
  const step4Status = ref<StepStatus>('idle')
  const reviewData = ref<ReviewData | null>(null)
  const step4Error = ref('')

  // ── Step 5: 填报 Enablon ──
  const step5Status = ref<StepStatus>('idle')
  const step5Error = ref('')

  // ── Computed ──

  const batchId = computed(() => batchInfo.value?.batchId ?? '')

  // ── Step 1 Actions ──

  function setStep1Loading() {
    step1Status.value = 'loading'
    step1Error.value = ''
  }

  /** 深链/结果页恢复批次时回填 batchInfo（不改动步骤状态），供 Step5 取 batchId */
  function restoreBatchInfo(info: BatchInfo) {
    batchInfo.value = info
  }

  function setStep1Success(info: BatchInfo) {
    batchInfo.value = info
    step1Status.value = 'success'
    step1Error.value = ''
  }

  function setStep1Error(err: string) {
    step1Error.value = err
    step1Status.value = 'failed'
  }

  // ── Step 2 Actions ──

  function setStep2Loading() {
    step2Status.value = 'loading'
    step2Error.value = ''
  }

  function setStep2Success(files: UploadedFileItem[]) {
    uploadedFiles.value = files
    step2Status.value = 'success'
    step2Error.value = ''
  }

  function setStep2Error(err: string) {
    step2Error.value = err
    step2Status.value = 'failed'
  }

  // ── Step 3 Actions ──

  function setStep3Loading() {
    step3Status.value = 'loading'
    step3Error.value = ''
    tasks.value = []
  }

  function updateTasks(newTasks: TaskInfo[]) {
    tasks.value = newTasks
  }

  function setStep3Success() {
    step3Status.value = 'success'
    step3Error.value = ''
    clearPolling()
  }

  function setStep3Error(err: string) {
    step3Error.value = err
    step3Status.value = 'failed'
    clearPolling()
  }

  function setPollingTimer(timer: ReturnType<typeof setInterval>) {
    pollingTimer.value = timer
  }

  function clearPolling() {
    if (pollingTimer.value) {
      clearInterval(pollingTimer.value)
      pollingTimer.value = null
    }
  }

  // ── Step 4 Actions ──


  function setStep4Loading() {
    step4Status.value = 'loading'
    step4Error.value = ''
  }

  function setStep4Success(data: ReviewData) {
    reviewData.value = data
    step4Status.value = 'success'
    step4Error.value = ''
  }

  function setStep4Error(err: string) {
    step4Error.value = err
    step4Status.value = 'failed'
  }

  // ── Step 5 Actions ──

  function setStep5Loading() {
    step5Status.value = 'loading'
    step5Error.value = ''
  }

  function setStep5Success() {
    step5Status.value = 'success'
    step5Error.value = ''
  }

  function setStep5Error(err: string) {
    step5Error.value = err
    step5Status.value = 'failed'
  }

  // ── Reset ──

  function resetAll() {
    step1Status.value = 'idle'
    selectedSite.value = ''
    selectedMonth.value = ''
    batchInfo.value = null
    step1Error.value = ''
    step2Status.value = 'idle'
    uploadedFiles.value = []
    step2Error.value = ''
    step3Status.value = 'idle'
    tasks.value = []
    step3Error.value = ''
    clearPolling()
    step4Status.value = 'idle'
    reviewData.value = null
    step4Error.value = ''
    step5Status.value = 'idle'
    step5Error.value = ''
  }

  return {
    // State
    step1Status, selectedSite, selectedMonth, batchInfo, step1Error,
    step2Status, uploadedFiles, step2Error,
    step3Status, tasks, step3Error,
    step4Status, reviewData, step4Error,
    step5Status, step5Error,
    // Computed
    batchId,
    // Actions
    setStep1Loading, setStep1Success, setStep1Error, restoreBatchInfo,
    setStep2Loading, setStep2Success, setStep2Error,
    setStep3Loading, updateTasks, setStep3Success, setStep3Error,
    setPollingTimer, clearPolling,
    setStep4Loading, setStep4Success, setStep4Error,
    setStep5Loading, setStep5Success, setStep5Error,
    resetAll,
  }
})
