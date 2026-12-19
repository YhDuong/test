<template>
  <div v-if="data" class="result-preview se-card">
    <div class="preview-toolbar">
      <div class="toolbar-left">
        <h3 class="preview-title">{{ $t('step4.title') }}</h3>
        <span class="toolbar-meta">{{ $t('step4.indicatorCount', { n: tableRows.length }) }}</span>
      </div>
      <div class="toolbar-right">
        <el-input
          v-model="keyword"
          :placeholder="$t('result.searchIndicator')"
          clearable
          class="toolbar-search"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button @click="exportExcel">
          <el-icon class="el-icon--left"><Download /></el-icon>
          {{ $t('common.exportExcel') }}
        </el-button>
      </div>
    </div>

    <el-table
      v-if="filteredRows.length"
      :data="filteredRows"
      size="small"
      stripe
      border
      class="result-table"
      style="width: 100%"
    >
      <el-table-column :label="$t('step4.indicator')" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          <span class="indicator-name">{{ row.name }}</span>
        </template>
      </el-table-column>

      <el-table-column :label="$t('step4.value')" width="120" align="right">
        <template #default="{ row }">
          <span class="num">{{ formatValue(row.value) }}</span>
        </template>
      </el-table-column>

      <el-table-column prop="unit" :label="$t('step4.unit')" width="88" align="center" />

      <el-table-column :label="$t('step4.attachments')" min-width="280">
        <template #default="{ row }">
          <div v-if="row.attachments.length" class="attachment-list">
            <button
              v-for="file in row.attachments"
              :key="file.taskId"
              type="button"
              class="attachment-link"
              :title="file.fileName"
              @click="openPreview(file)"
            >
              {{ file.fileName }}
            </button>
          </div>
          <span v-else class="muted">—</span>
        </template>
      </el-table-column>
    </el-table>

    <el-empty
      v-else
      :image-size="72"
      :description="tableRows.length === 0 ? $t('step4.noResults') : $t('result.noMatch')"
    />

    <FilePreviewDrawer v-model="drawerVisible" :file="drawerFile" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { storeToRefs } from 'pinia'
import * as XLSX from 'xlsx'
import { ElMessage } from 'element-plus'
import FilePreviewDrawer from '@/components/FilePreviewDrawer.vue'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import type { FileReviewItem } from '@/services/api'

const { t } = useI18n()
const store = useBatchWorkflowStore()
const { reviewData } = storeToRefs(store)

const data = computed(() => reviewData.value)
const keyword = ref('')

interface AttachmentRef {
  taskId: string
  fileName: string
}

interface PreviewRow {
  indicatorRef: string
  name: string
  value: number | null
  unit: string
  attachments: AttachmentRef[]
}

/** 按指标聚合：一行一个指标，附件取自所有贡献该指标的文件 */
const tableRows = computed<PreviewRow[]>(() => {
  if (!data.value) return []

  const attachmentsByIndicator = new Map<string, AttachmentRef[]>()
  for (const file of data.value.files) {
    const seen = new Set<string>()
    for (const row of file.contributions) {
      if (!row.indicatorRef || seen.has(row.indicatorRef)) continue
      seen.add(row.indicatorRef)
      if (!attachmentsByIndicator.has(row.indicatorRef)) {
        attachmentsByIndicator.set(row.indicatorRef, [])
      }
      attachmentsByIndicator.get(row.indicatorRef)!.push({
        taskId: file.taskId,
        fileName: file.fileName,
      })
    }
  }

  return data.value.indicatorSummary.map((item) => ({
    indicatorRef: item.indicatorRef,
    name: item.name,
    value: item.value,
    unit: item.unit,
    attachments: attachmentsByIndicator.get(item.indicatorRef) ?? [],
  }))
})

const filteredRows = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return tableRows.value
  return tableRows.value.filter(
    (row) =>
      row.name.toLowerCase().includes(kw) ||
      row.indicatorRef.toLowerCase().includes(kw) ||
      row.attachments.some((a) => a.fileName.toLowerCase().includes(kw)),
  )
})

const drawerVisible = ref(false)
const drawerFile = ref<FileReviewItem | null>(null)

function openPreview(attachment: AttachmentRef) {
  const file = data.value?.files.find((f) => f.taskId === attachment.taskId)
  if (!file) return
  drawerFile.value = file
  drawerVisible.value = true
}

function formatValue(value: number | null): string {
  return value === null || value === undefined ? '—' : value.toLocaleString()
}

function exportExcel() {
  if (!data.value) return

  const sheet = tableRows.value.map((row) => ({
    [t('step4.indicator')]: row.name,
    [t('step4.value')]: row.value,
    [t('step4.unit')]: row.unit,
    [t('step4.attachments')]: row.attachments.map((a) => a.fileName).join('; '),
  }))

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(sheet), 'Summary')
  XLSX.writeFile(wb, `smart-evidence-${data.value.batchId}.xlsx`)
  ElMessage.success(t('result.exported'))
}
</script>

<style scoped>
.result-preview {
  padding: var(--se-gap-3) var(--se-gap-4) var(--se-gap-4);
}

.preview-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--se-gap-3);
  margin-bottom: var(--se-gap-3);
  flex-wrap: wrap;
}

.toolbar-left {
  display: flex;
  align-items: baseline;
  gap: var(--se-gap-2);
  min-width: 0;
}

.preview-title {
  margin: 0;
  font-size: 15px;
  font-weight: 650;
  color: var(--se-text-1);
}

.toolbar-meta {
  font-size: 12px;
  color: var(--se-text-3);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: var(--se-gap-2);
  flex-wrap: wrap;
}

.toolbar-search {
  width: 240px;
  max-width: 100%;
}

.result-table :deep(.el-table__cell) {
  padding: 6px 10px;
}

.result-table :deep(.el-table__header .el-table__cell) {
  padding: 8px 10px;
  background: var(--se-bg-subtle);
  color: var(--se-text-2);
  font-weight: 600;
}

.indicator-name {
  font-weight: 500;
  color: var(--se-text-1);
}

.num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.attachment-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.35;
}

.attachment-link {
  display: block;
  max-width: 100%;
  padding: 0;
  border: 0;
  background: none;
  color: var(--se-primary);
  font: inherit;
  font-size: 12px;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment-link:hover {
  text-decoration: underline;
}

@media (max-width: 900px) {
  .result-preview {
    padding: var(--se-gap-3);
  }

  .toolbar-search {
    width: 100%;
  }
}
</style>
