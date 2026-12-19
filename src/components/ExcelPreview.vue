<template>
  <div class="excel-preview">
    <div v-if="loading" class="loading-state">
      <el-icon class="is-loading"><Loading /></el-icon>
      <span>{{ $t('excel.loading') }}</span>
    </div>
    <div v-else-if="sheets.length === 0" class="error-state">
      <el-result icon="error" :title="$t('excel.parseFailed')" :sub-title="$t('excel.parseFailedHint')">
        <template #extra>
          <el-button type="primary" @click="downloadFile">{{ $t('result.download') }}</el-button>
        </template>
      </el-result>
    </div>
    <div v-else class="spreadsheet-view">
      <div class="sheet-tabs">
        <el-radio-group v-model="activeSheet" size="small">
          <el-radio-button v-for="(sheet, idx) in sheets" :key="idx" :value="idx">
            {{ sheet.name }}
          </el-radio-button>
        </el-radio-group>
        <el-button size="small" type="primary" link class="download-btn" @click="downloadFile">
          <el-icon><Download /></el-icon> {{ $t('common.download') }}
        </el-button>
      </div>
      <div class="table-wrapper">
        <el-table
          v-if="currentData.length > 0"
          :data="currentData"
          size="small"
          stripe
          border
          max-height="400px"
          style="width:100%"
        >
          <el-table-column
            v-for="(col, ci) in currentHeaders"
            :key="ci"
            :label="col.label"
            :width="col.width"
            show-overflow-tooltip
          >
            <template #default="{ row }">{{ row[ci] ?? '' }}</template>
          </el-table-column>
        </el-table>
        <div v-else class="empty-sheet">{{ $t('excel.emptySheet') }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import * as XLSX from 'xlsx'
import { getTaskFileUrl } from '@/services/api'

const props = defineProps<{ taskId: string }>()

interface SheetView {
  name: string
  headers: { label: string; width?: number }[]
  rows: Record<number, string>[]
}

const loading = ref(true)
const sheets = ref<SheetView[]>([])
const activeSheet = ref(0)

const currentData = computed(() => sheets.value[activeSheet.value]?.rows ?? [])
const currentHeaders = computed(() => sheets.value[activeSheet.value]?.headers ?? [])

function downloadFile() {
  const a = document.createElement('a')
  a.href = getTaskFileUrl(props.taskId)
  a.download = ''
  a.click()
}

function excelColLabel(n: number): string {
  let label = ''
  while (n >= 0) {
    label = String.fromCharCode(65 + (n % 26)) + label
    n = Math.floor(n / 26) - 1
  }
  return label
}

onMounted(async () => {
  try {
    const resp = await fetch(getTaskFileUrl(props.taskId))
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const arrayBuffer = await resp.arrayBuffer()
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' })

    const sheetViews: SheetView[] = workbook.SheetNames.map((name) => {
      const ws = workbook.Sheets[name]
      const jsonData = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, defval: '' })
      const maxCols = jsonData.reduce((max, row) => Math.max(max, (row as any[]).length), 0)
      const headers = Array.from({ length: maxCols }, (_, i) => ({
        label: excelColLabel(i),
        width: Math.min(200, Math.max(60, 180 / Math.min(maxCols, 6))),
      }))
      const rows = jsonData.slice(1).map((row: any[]) => {
        const obj: Record<number, string> = {}
        for (let i = 0; i < maxCols; i++) {
          const val = row[i]
          obj[i] = val !== null && val !== undefined ? String(val) : ''
        }
        return obj
      })
      return { name, headers, rows }
    })
    sheets.value = sheetViews
  } catch (e) {
    console.error('Excel preview failed:', e)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.excel-preview {
  display: flex;
  flex-direction: column;
  min-height: 300px;
  border: 1px solid var(--se-border);
  border-radius: var(--se-radius);
  overflow: hidden;
  background: var(--se-bg-card);
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--se-gap-2);
  height: 300px;
  font-size: 14px;
  color: var(--se-text-3);
}

.error-state {
  padding: var(--se-gap-4);
}

.spreadsheet-view {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.sheet-tabs {
  display: flex;
  align-items: center;
  gap: var(--se-gap-3);
  padding: var(--se-gap-2) var(--se-gap-3);
  border-bottom: 1px solid var(--se-border);
  background: var(--se-bg-subtle);
}

.download-btn {
  margin-left: auto;
}

.table-wrapper {
  flex: 1;
  overflow: auto;
}

.empty-sheet {
  padding: var(--se-gap-6);
  text-align: center;
  color: var(--se-text-4);
}
</style>
