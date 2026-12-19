<template>
  <div class="batch-list-view">
    <div class="page-header">
      <div>
        <h2 class="page-title">{{ $t('batch.listTitle') }}</h2>
        <p class="page-subtitle">{{ $t('batch.total', { n: batches.length }) }}</p>
      </div>
      <el-button type="primary" @click="$router.push('/new')">
        <el-icon class="el-icon--left"><Plus /></el-icon>
        {{ $t('batch.newBatch') }}
      </el-button>
    </div>

    <el-alert
      v-if="loadError"
      class="load-error"
      type="error"
      show-icon
      :closable="false"
      :title="$t('common.loadFailed')"
    >
      <template #default>
        <div class="load-error-body">
          <span>{{ loadError }}</span>
          <el-button size="small" @click="fetchBatches">{{ $t('generic.retry') }}</el-button>
        </div>
      </template>
    </el-alert>

    <div class="se-card table-card">
      <div class="toolbar">
        <el-input
          v-model="keyword"
          :placeholder="$t('batch.searchPlaceholder')"
          clearable
          class="toolbar-search"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>

        <el-select
          v-model="statusFilter"
          :placeholder="$t('batch.filterStatus')"
          clearable
          class="toolbar-filter"
        >
          <el-option
            v-for="s in statusOptions"
            :key="s"
            :label="$t(`status.${s}`)"
            :value="s"
          />
        </el-select>

        <el-button class="toolbar-refresh" :loading="loading" @click="refreshAll">
          <el-icon class="el-icon--left"><Refresh /></el-icon>
          {{ $t('common.refresh') }}
        </el-button>
      </div>

      <el-table v-loading="loading" :data="filteredBatches" stripe style="width: 100%">
        <el-table-column :label="$t('batch.name')" min-width="260">
          <template #default="{ row }">
            <div class="batch-cell">
              <span class="batch-name">{{ row.name || row.batchId }}</span>
              <span class="mono">{{ row.batchId }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column :label="$t('batch.site')" min-width="180">
          <template #default="{ row }">
            {{ getSiteDisplayName(row.site) }}
          </template>
        </el-table-column>

        <el-table-column prop="reportMonth" :label="$t('batch.reportMonth')" width="120" />

        <el-table-column :label="$t('batch.status')" width="120">
          <template #default="{ row }">
            <AppStatusTag :status="row.status" />
          </template>
        </el-table-column>

        <el-table-column :label="$t('batch.progress')" width="180">
          <template #default="{ row }">
            <div class="progress-cell">
              <el-progress
                :percentage="taskProgress(row)"
                :status="row.status === 'FAILED' ? 'exception' : undefined"
                :stroke-width="6"
                :show-text="false"
              />
              <span class="progress-text">
                {{ row.completedCount + row.failedCount }} / {{ row.taskCount }}
                <span v-if="row.failedCount > 0" class="progress-failed">· {{ row.failedCount }}</span>
              </span>
            </div>
          </template>
        </el-table-column>

        <el-table-column :label="$t('batch.fillStatus')" width="120">
          <template #default="{ row }">
            <AppStatusTag
              v-if="fillStatuses[row.batchId]"
              prefix="enablonFill"
              :status="fillStatuses[row.batchId].status"
            />
            <span v-else class="muted">—</span>
          </template>
        </el-table-column>

        <el-table-column :label="$t('batch.createdAt')" width="160">
          <template #default="{ row }">
            <span class="time-cell">{{ formatTime(row.createdAt) }}</span>
          </template>
        </el-table-column>

        <el-table-column :label="$t('batch.actions')" width="140" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="handleViewDetail(row)">
              {{ $t('batch.viewDetail') }}
            </el-button>
            <el-popconfirm
              :title="$t('batch.delete') + '?'"
              @confirm="handleDelete(row.batchId)"
            >
              <template #reference>
                <el-button size="small" type="danger" link>
                  {{ $t('batch.delete') }}
                </el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>

        <template #empty>
          <el-empty :description="batches.length === 0 ? $t('batch.noBatches') : $t('batch.noMatch')">
            <el-button v-if="batches.length === 0" type="primary" @click="$router.push('/new')">
              {{ $t('batch.newBatch') }}
            </el-button>
          </el-empty>
        </template>
      </el-table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppStatusTag from '@/components/AppStatusTag.vue'
import {
  listBatches, deleteBatch, listSites, getRpaFillStatuses,
  type BatchInfo, type SiteConfig, type RpaFillStatus,
} from '@/services/api'

const router = useRouter()
const loading = ref(false)
const batches = ref<BatchInfo[]>([])
const siteMap = ref<Record<string, SiteConfig>>({})
const fillStatuses = ref<Record<string, RpaFillStatus>>({})
const loadError = ref('')

const keyword = ref('')
const statusFilter = ref('')

const statusOptions = ['CREATED', 'UPLOADING', 'PROCESSING', 'COMPLETED', 'PARTIAL', 'FAILED']

const filteredBatches = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return batches.value.filter((b) => {
    if (statusFilter.value && b.status !== statusFilter.value) return false
    if (!kw) return true
    const site = siteMap.value[b.site]
    return [b.batchId, b.name, b.site, site?.siteName ?? '']
      .some(v => v?.toLowerCase().includes(kw))
  })
})

onMounted(refreshAll)

async function refreshAll() {
  await Promise.all([fetchBatches(), fetchSites(), fetchFillStatuses()])
}

async function fetchFillStatuses() {
  try {
    fillStatuses.value = await getRpaFillStatuses()
  } catch {
    // 状态加载失败不阻断列表
  }
}

async function fetchBatches() {
  loading.value = true
  loadError.value = ''
  try {
    batches.value = await listBatches()
  } catch (e: any) {
    loadError.value = e?.response?.data?.error || e?.message || String(e)
  } finally {
    loading.value = false
  }
}

async function fetchSites() {
  try {
    const list = await listSites()
    for (const s of list) {
      siteMap.value[s.siteCode] = s
    }
  } catch {
    // 站点名仅用于展示，失败时回退显示站点代码
  }
}

async function handleDelete(batchId: string) {
  try {
    await deleteBatch(batchId)
    batches.value = batches.value.filter(b => b.batchId !== batchId)
  } catch (e: any) {
    loadError.value = e?.response?.data?.error || e?.message || String(e)
  }
}

function handleViewDetail(row: BatchInfo) {
  const { batchId, status } = row
  if (status === 'COMPLETED' || status === 'PARTIAL') {
    router.push(`/review/${batchId}`)
  } else if (status === 'PROCESSING') {
    router.push(`/process/${batchId}`)
  } else {
    router.push(`/upload/${batchId}`)
  }
}

function getSiteDisplayName(siteCode: string): string {
  const site = siteMap.value[siteCode]
  return site ? site.siteName : siteCode
}

function taskProgress(row: BatchInfo): number {
  if (!row.taskCount) return 0
  return Math.round(((row.completedCount + row.failedCount) / row.taskCount) * 100)
}

function formatTime(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
</script>

<style scoped>
.load-error {
  margin-bottom: var(--se-gap-4);
}

.load-error-body {
  display: flex;
  align-items: center;
  gap: var(--se-gap-3);
  flex-wrap: wrap;
}

.table-card {
  overflow: hidden;
}

.toolbar {
  display: flex;
  gap: var(--se-gap-3);
  align-items: center;
  padding: var(--se-gap-4);
  border-bottom: 1px solid var(--se-border);
  flex-wrap: wrap;
}

.toolbar-search {
  width: 320px;
  max-width: 100%;
}

.toolbar-filter {
  width: 170px;
}

.toolbar-refresh {
  margin-left: auto;
}

.batch-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.batch-name {
  font-weight: 600;
  color: var(--se-text-1);
}

.progress-cell {
  display: flex;
  align-items: center;
  gap: var(--se-gap-2);
}

.progress-cell :deep(.el-progress) {
  flex: 1;
}

.progress-text {
  flex: none;
  font-size: 12px;
  color: var(--se-text-3);
  font-variant-numeric: tabular-nums;
}

.progress-failed {
  color: var(--se-danger);
}

.time-cell {
  font-size: 13px;
  color: var(--se-text-3);
  font-variant-numeric: tabular-nums;
}
</style>
