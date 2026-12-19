<template>
  <AppStepCard
    :step="2"
    title-key="step2.title"
    :status="step2Status"
    :tag-status="tagStatus"
    :disabled="!isEnabled && step2Status !== 'loading' && step2Status !== 'success'"
    :error="step2Status === 'failed' ? step2Error : ''"
  >
    <div v-if="isEnabled || step2Status === 'loading'" class="upload-area">
      <el-upload
        ref="uploadRef"
        v-model:file-list="fileList"
        :auto-upload="false"
        multiple
        drag
        :accept="'.pdf,.png,.jpg,.jpeg,.xlsx,.xls'"
        :disabled="step2Status === 'loading'"
        class="uploader"
      >
        <el-icon class="uploader-icon"><UploadFilled /></el-icon>
        <div class="uploader-text">{{ $t('step2.dragHint') }}</div>
        <template #tip>
          <div class="uploader-tip">{{ $t('step2.tip') }}</div>
        </template>
      </el-upload>

      <div class="upload-actions">
        <el-button
          type="primary"
          :loading="step2Status === 'loading'"
          :disabled="fileList.length === 0"
          @click="handleUpload"
        >
          {{ step2Status === 'loading' ? $t('step2.uploading') : $t('step2.btnUpload') }}
        </el-button>
        <span v-if="fileList.length > 0" class="file-count">
          {{ $t('step2.chooseFiles') }}: {{ fileList.length }}
        </span>
      </div>
    </div>

    <div v-if="uploadedFiles.length > 0" class="upload-result">
      <div class="result-header">
        <span class="section-title">{{ $t('step2.uploadedFiles') }}</span>
        <span class="count-badge">{{ uploadedFiles.length }}</span>
      </div>
      <el-table :data="uploadedFiles" size="small" stripe>
        <el-table-column prop="fileName" :label="$t('step2.fileName')" min-width="240" show-overflow-tooltip />
        <el-table-column :label="$t('step2.taskId')" width="130">
          <template #default="{ row }">
            <span class="mono">{{ row.taskId }}</span>
          </template>
        </el-table-column>
        <el-table-column :label="$t('step2.status')" width="120">
          <template #default="{ row }">
            <AppStatusTag
              :status="row.duplicateOf ? 'DUPLICATE' : row.status"
              :label="row.duplicateOf ? $t('step2.duplicate') : undefined"
            />
          </template>
        </el-table-column>
        <el-table-column :label="$t('step2.duplicate')" min-width="140">
          <template #default="{ row }">
            <span v-if="row.duplicateOf" class="duplicate-ref">{{
              $t('step2.duplicateOf', { id: row.duplicateOf })
            }}</span>
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>
      </el-table>
    </div>
  </AppStepCard>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { storeToRefs } from 'pinia'
import type { UploadInstance, UploadUserFile } from 'element-plus'
import AppStepCard from '@/components/AppStepCard.vue'
import AppStatusTag from '@/components/AppStatusTag.vue'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { uploadBatchFiles } from '@/services/api'

const store = useBatchWorkflowStore()
const { step1Status, step2Status, uploadedFiles, batchId, step2Error } = storeToRefs(store)
const { setStep2Loading, setStep2Success, setStep2Error } = store

const isEnabled = computed(() =>
  step1Status.value === 'success' && (step2Status.value === 'idle' || step2Status.value === 'failed')
)

const tagStatus = computed(() => {
  if (step2Status.value !== 'idle') return step2Status.value
  return step1Status.value === 'success' ? 'pending' : 'idle'
})

const uploadRef = ref<UploadInstance>()
const fileList = ref<UploadUserFile[]>([])

async function handleUpload() {
  const rawFiles = fileList.value
    .filter(f => f.raw)
    .map(f => f.raw as File)

  if (rawFiles.length === 0) return

  try {
    setStep2Loading()
    const result = await uploadBatchFiles(batchId.value, rawFiles)
    setStep2Success(result.files)
    fileList.value = []
  } catch (e: any) {
    setStep2Error(e?.response?.data?.error || e?.message || String(e))
  }
}
</script>

<style scoped>
.upload-area {
  margin-bottom: var(--se-gap-4);
}

.uploader :deep(.el-upload-dragger) {
  border-radius: var(--se-radius);
  border: 1px dashed var(--se-border-strong);
  background: var(--se-bg-subtle);
  padding: var(--se-gap-5) var(--se-gap-4);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.uploader :deep(.el-upload-dragger:hover) {
  border-color: var(--se-primary);
  background: var(--se-primary-weak);
}

.uploader-icon {
  font-size: 40px;
  color: var(--se-primary);
  margin-bottom: var(--se-gap-2);
}

.uploader-text {
  font-size: 14px;
  color: var(--se-text-2);
}

.uploader-tip {
  margin-top: var(--se-gap-2);
  font-size: 12px;
  color: var(--se-text-4);
  text-align: center;
}

.upload-actions {
  display: flex;
  align-items: center;
  gap: var(--se-gap-4);
  margin-top: var(--se-gap-3);
}

.file-count {
  font-size: 13px;
  color: var(--se-text-3);
}

.upload-result {
  margin-top: var(--se-gap-2);
}

.result-header {
  display: flex;
  align-items: center;
  gap: var(--se-gap-2);
  margin-bottom: var(--se-gap-2);
}

.result-header .section-title {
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

.duplicate-ref {
  color: var(--se-warning);
  font-family: var(--se-mono);
  font-size: 12px;
}
</style>
