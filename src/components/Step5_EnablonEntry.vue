<template>
  <AppStepCard
    :step="5"
    title-key="step5.title"
    :status="step5Status"
    :disabled="!isEnabled && !isRunning"
  >
    <div v-if="fillStatus && fillStatus.status !== 'NONE'" class="fill-status-line">
      <span class="fill-status-label">{{ $t('enablonFill.title') }}</span>
      <AppStatusTag prefix="enablonFill" :status="fillStatus.status" />
      <span v-if="fillStatus.finishedAt" class="fill-status-time">{{ formatFillTime(fillStatus.finishedAt) }}</span>
      <span v-if="fillStatus.error" class="fill-status-err">{{ fillStatus.error }}</span>
    </div>

    <div v-if="isEnabled" class="enablon-section">
      <p class="enablon-hint">{{ $t('step5.hint') }}</p>
      <el-button type="primary" size="large" :loading="isRunning" @click="handleFillEnablon">
        <el-icon class="el-icon--left"><Link /></el-icon>
        {{ $t('step5.btnFillEnablon') }}
      </el-button>
    </div>

    <!-- RPA 任务进行中：状态 + 实时日志 -->
    <div v-if="rpaTaskId && isRunning" class="rpa-panel">
      <el-alert type="info" :closable="false" show-icon>
        <template #title>{{ $t('step5.loginWaiting') }}</template>
      </el-alert>
      <div class="rpa-log-title">{{ $t('step5.logTitle') }}</div>
      <pre class="rpa-log">{{ rpaLog.join('\n') || '...' }}</pre>
    </div>

    <!-- 成功：结果 + 截图 -->
    <div v-if="step5Status === 'success'" class="step-result">
      <el-alert type="success" :closable="false" show-icon :title="$t('step5.opened')" />
      <div v-if="rpaResult?.rows?.length" class="rpa-rows">
        <div v-for="(row, i) in rpaResult.rows" :key="i" class="rpa-row">{{ row }}</div>
      </div>
      <div v-if="rpaResult?.shots?.length" class="rpa-shots">
        <img
          v-for="name in rpaResult.shots"
          :key="name"
          :src="getRpaShotUrl(name)"
          class="rpa-shot"
          :alt="name"
        />
      </div>
    </div>

    <!-- 失败 -->
    <div v-if="step5Status === 'failed'" class="step-result">
      <el-alert type="error" :closable="false" show-icon :title="step5Error" />
      <template v-if="rpaTaskId">
        <div class="rpa-log-title">{{ $t('step5.logTitle') }}</div>
        <pre class="rpa-log">{{ rpaLog.join('\n') }}</pre>
        <div v-if="rpaResult?.shots?.length" class="rpa-shots">
          <img
            v-for="name in rpaResult.shots"
            :key="name"
            :src="getRpaShotUrl(name)"
            class="rpa-shot"
            :alt="name"
          />
        </div>
      </template>
    </div>
  </AppStepCard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import { storeToRefs } from 'pinia'
import AppStepCard from '@/components/AppStepCard.vue'
import AppStatusTag from '@/components/AppStatusTag.vue'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { createRpaTask, getRpaTaskStatus, getRpaShotUrl, getRpaFillStatus } from '@/services/api'
import type { RpaTaskResult, RpaFillStatus } from '@/services/api'

const { t } = useI18n()
const store = useBatchWorkflowStore()
const { step4Status, step5Status, step5Error, batchId } = storeToRefs(store)
const { setStep5Loading, setStep5Success, setStep5Error } = store

// ---- RPA 任务本地状态 ----
const rpaTaskId = ref('')
const rpaLog = ref<string[]>([])
const rpaResult = ref<RpaTaskResult | null>(null)
let pollTimer: ReturnType<typeof setInterval> | null = null

// ---- 服务端填报状态（留痕表派生：未填报/填报中/已完成/失败）----
const fillStatus = ref<RpaFillStatus | null>(null)

async function loadFillStatus() {
  if (!batchId.value) return
  try {
    fillStatus.value = await getRpaFillStatus(batchId.value)
  } catch {
    // 状态获取失败不阻断填报
  }
}

onMounted(loadFillStatus)
watch(batchId, loadFillStatus)

function formatFillTime(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const isEnabled = computed(() =>
  step4Status.value === 'success' && (step5Status.value === 'idle' || step5Status.value === 'failed')
)
const isRunning = computed(() => step5Status.value === 'loading')

/** 等待 pywebview 桥就绪（远程 URL 注入有时序，官方机制） */
async function awaitBridgeReady(): Promise<void> {
  if (window.pywebview?.api) return
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, 5000) // 超时兜底，由后续调用报错
    window.addEventListener('pywebviewready', () => { clearTimeout(timer); resolve() }, { once: true })
  })
}

async function handleFillEnablon() {
  // 桌面客户端特性检测：无 JS 桥 = 浏览器模式，降级提示
  if (!window.pywebview) {
    ElMessage.warning(t('step5.noBridge'))
    return
  }
  // 没有 batchId 会退化成登录探活（无 FillPlan），直接拦住并提示
  if (!batchId.value) {
    setStep5Error(t('step5.noBatch'))
    return
  }
  setStep5Loading()
  rpaTaskId.value = ''
  rpaLog.value = []
  rpaResult.value = null
  try {
    // 1. 创建 RPA 任务（服务端按 batchId 组装 FillPlan + 签发一次性 token）
    const { taskId, token } = await createRpaTask(batchId.value)
    rpaTaskId.value = taskId
    loadFillStatus() // 立即显示「待执行」

    // 2. JS 桥直调本地执行器（弹真实浏览器 → 等登录 → 接管）
    await awaitBridgeReady()
    const res = await window.pywebview!.api!.run_rpa(taskId, token)
    if (res?.status === 'busy') {
      throw new Error(t('step5.busy'))
    }

    // 3. 轮询任务状态，渲染日志/结果/截图
    startPolling(taskId)
  } catch (e: any) {
    // 优先展示服务端错误文案（如「批次未完成，不能填报」），否则退回 axios 消息
    setStep5Error(e?.response?.data?.error || e?.message || String(e))
  }
}

function startPolling(taskId: string) {
  stopPolling()
  pollTimer = setInterval(async () => {
    try {
      const s = await getRpaTaskStatus(taskId)
      rpaLog.value = s.log || []
      // 服务端留痕状态（待执行→填报中→已完成/失败）随执行进度刷新
      loadFillStatus()
      if (s.status === 'DONE' || s.status === 'FAILED') {
        stopPolling()
        rpaResult.value = s.result
        loadFillStatus()
        if (s.status === 'DONE' && s.result?.ok) {
          setStep5Success()
        } else {
          const err = s.result?.error || rpaLog.value.at(-1) || t('status.failed')
          setStep5Error(err)
        }
      }
    } catch {
      // 单次轮询失败（网络抖动）忽略，下一轮重试
    }
  }, 1500)
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

onBeforeUnmount(stopPolling)
</script>

<style scoped>
.enablon-section {
  padding: var(--se-gap-5);
  border-radius: var(--se-radius);
  border: 1px dashed var(--se-primary-soft);
  background: var(--se-primary-weak);
  text-align: center;
}

.enablon-hint {
  color: var(--se-text-2);
  font-size: 13px;
  line-height: 1.7;
  margin-bottom: var(--se-gap-4);
  text-align: left;
}

.step-result {
  margin-top: var(--se-gap-3);
}

.rpa-panel {
  margin-top: var(--se-gap-3);
}

.rpa-log-title {
  margin: var(--se-gap-3) 0 var(--se-gap-2);
  font-size: 13px;
  font-weight: 600;
  color: var(--se-text-2);
}

.rpa-log {
  max-height: 220px;
  overflow: auto;
  padding: 12px 14px;
  border-radius: var(--se-radius-sm);
  background: #0d1117;
  color: #c9d1d9;
  font-family: var(--se-mono);
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
}

.rpa-rows {
  margin-top: var(--se-gap-3);
  font-family: var(--se-mono);
  font-size: 13px;
  line-height: 1.7;
  color: var(--se-text-1);
}

.rpa-row {
  padding: 2px 0;
}

.rpa-shots {
  margin-top: var(--se-gap-3);
}

.rpa-shot {
  max-width: 100%;
  margin: 6px 0;
  border: 1px solid var(--se-border);
  border-radius: var(--se-radius-sm);
}

.fill-status-line {
  display: flex;
  align-items: center;
  gap: var(--se-gap-2);
  margin-bottom: var(--se-gap-3);
  font-size: 13px;
}

.fill-status-label {
  color: var(--se-text-3);
}

.fill-status-time {
  color: var(--se-text-3);
  font-variant-numeric: tabular-nums;
}

.fill-status-err {
  color: var(--se-danger);
}
</style>
