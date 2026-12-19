<template>
  <el-drawer
    v-model="visible"
    :title="file?.fileName || $t('result.originalFile')"
    size="min(1100px, 94vw)"
    destroy-on-close
    class="preview-drawer"
  >
    <div v-if="file" class="drawer-body">
      <!-- 元信息 -->
      <div class="meta-row">
        <div class="meta-item">
          <span class="meta-label">{{ $t('step2.taskId') }}</span>
          <span class="mono">{{ file.taskId }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('step2.status') }}</span>
          <AppStatusTag :status="file.status" />
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('result.md5') }}</span>
          <span class="mono">{{ shortMd5 }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">{{ $t('result.extractedRows') }}</span>
          <span class="meta-value">{{ file.contributions.length }}</span>
        </div>
      </div>

      <!-- 原始文件预览 -->
      <h4 class="drawer-subtitle">{{ $t('result.originalFile') }}</h4>
      <div class="viewer">
        <iframe
          v-if="isPdf"
          :src="fileUrl"
          class="viewer-pdf"
          frameborder="0"
        />
        <ExcelPreview v-else-if="isExcel" :task-id="file.taskId" />
        <div v-else-if="isImage" class="viewer-image">
          <el-image
            :src="fileUrl"
            fit="contain"
            :preview-src-list="[fileUrl]"
            preview-teleported
          />
        </div>
        <el-result
          v-else
          icon="info"
          :title="$t('result.unsupportedPreview')"
          :sub-title="$t('result.unsupportedPreviewHint')"
        >
          <template #extra>
            <el-button type="primary" @click="downloadFile(file.taskId)">
              {{ $t('result.download') }}
            </el-button>
          </template>
        </el-result>
      </div>

      <!-- 取数行 -->
      <h4 class="drawer-subtitle">
        {{ $t('result.extractedRows') }}
        <span class="count-badge">{{ file.contributions.length }}</span>
      </h4>
      <ContributionTable v-if="file.contributions.length" :rows="file.contributions" :show-scope="false" />
      <el-empty v-else :description="$t('step4.noResults')" :image-size="80" />
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppStatusTag from '@/components/AppStatusTag.vue'
import ContributionTable from '@/components/ContributionTable.vue'
import ExcelPreview from '@/components/ExcelPreview.vue'
import { getTaskFileUrl, isPdfFile, isImageFile, isExcelFile } from '@/services/api'
import type { FileReviewItem } from '@/services/api'

const props = defineProps<{
  modelValue: boolean
  file: FileReviewItem | null
}>()

const emit = defineEmits<{ 'update:modelValue': [boolean] }>()

const visible = computed({
  get: () => props.modelValue,
  set: v => emit('update:modelValue', v),
})

const fileUrl = computed(() => (props.file ? getTaskFileUrl(props.file.taskId) : ''))
const isPdf = computed(() => !!props.file && isPdfFile(props.file.fileName))
const isImage = computed(() => !!props.file && isImageFile(props.file.fileName))
const isExcel = computed(() => !!props.file && isExcelFile(props.file.fileName))

const shortMd5 = computed(() => {
  const md5 = props.file?.fileMd5
  return md5 ? `${md5.slice(0, 12)}…` : '—'
})

function downloadFile(taskId: string) {
  const a = document.createElement('a')
  a.href = getTaskFileUrl(taskId)
  a.download = props.file?.fileName || ''
  a.click()
}
</script>

<style scoped>
.drawer-body {
  display: flex;
  flex-direction: column;
  gap: var(--se-gap-3);
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--se-gap-5);
  padding: var(--se-gap-3) var(--se-gap-4);
  border-radius: var(--se-radius);
  background: var(--se-bg-subtle);
  border: 1px solid var(--se-border);
}

.meta-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.meta-label {
  font-size: 12px;
  color: var(--se-text-4);
}

.meta-value {
  font-size: 13px;
  font-weight: 600;
  color: var(--se-text-1);
}

.drawer-subtitle {
  display: flex;
  align-items: center;
  gap: var(--se-gap-2);
  margin-top: var(--se-gap-2);
  font-size: 14px;
  font-weight: 600;
  color: var(--se-text-1);
}

.count-badge {
  padding: 1px 8px;
  border-radius: 999px;
  background: var(--se-primary-weak);
  color: var(--se-primary);
  font-size: 12px;
  font-weight: 600;
}

.viewer {
  border: 1px solid var(--se-border);
  border-radius: var(--se-radius);
  overflow: hidden;
  background: var(--se-bg-subtle);
  min-height: 320px;
}

.viewer-pdf {
  width: 100%;
  height: 58vh;
  border: none;
  display: block;
}

.viewer-image {
  display: flex;
  justify-content: center;
  padding: var(--se-gap-4);
}

.viewer-image :deep(.el-image) {
  max-height: 58vh;
}
</style>
