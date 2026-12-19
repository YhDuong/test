<template>
  <el-table :data="rows" size="small" stripe :max-height="maxHeight">
    <el-table-column :label="$t('step4.indicator')" min-width="220" show-overflow-tooltip>
      <template #default="{ row }">
        <div class="indicator-name">{{ row.name }}</div>
        <div class="mono">{{ row.indicatorRef }}</div>
      </template>
    </el-table-column>

    <el-table-column :label="$t('step4.value')" width="130" align="right">
      <template #default="{ row }">
        <span class="num">{{ formatValue(row.value) }}</span>
      </template>
    </el-table-column>

    <el-table-column prop="unit" :label="$t('step4.unit')" width="80" />

    <el-table-column v-if="showScope" prop="scope" :label="$t('step4.scope')" width="150" show-overflow-tooltip />

    <el-table-column :label="$t('step4.role')" width="110">
      <template #default="{ row }">
        <el-tag
          :type="row.role === 'DIRECT' ? 'success' : 'warning'"
          size="small"
          effect="plain"
        >
          {{ row.role }}
        </el-tag>
      </template>
    </el-table-column>

    <el-table-column :label="$t('step4.rowStatus')" width="120">
      <template #default="{ row }">
        <AppStatusTag :status="row.status" />
      </template>
    </el-table-column>

    <el-table-column :label="$t('step4.periodSource')" width="140">
      <template #default="{ row }">{{ row.periodSource || '—' }}</template>
    </el-table-column>

    <el-table-column :label="$t('step4.definition')" min-width="170" show-overflow-tooltip>
      <template #default="{ row }">
        <span class="mono">{{ row.definitionId }}<template v-if="row.definitionVersion"> v{{ row.definitionVersion }}</template></span>
      </template>
    </el-table-column>

    <el-table-column :label="$t('step4.bindingIssues')" min-width="200">
      <template #default="{ row }">
        <template v-if="row.bindingIssues?.length">
          <el-tag
            v-for="(issue, i) in row.bindingIssues"
            :key="i"
            type="danger"
            size="small"
            class="issue-tag"
          >
            {{ issue }}
          </el-tag>
        </template>
        <span v-else class="muted">—</span>
      </template>
    </el-table-column>
  </el-table>
</template>

<script setup lang="ts">
import AppStatusTag from '@/components/AppStatusTag.vue'
import type { ContributionRow } from '@/services/api'

withDefaults(
  defineProps<{
    rows: ContributionRow[]
    showScope?: boolean
    maxHeight?: number | string
  }>(),
  { showScope: true },
)

function formatValue(value: number | null): string {
  return value === null || value === undefined ? '—' : value.toLocaleString()
}
</script>

<style scoped>
.indicator-name {
  font-weight: 500;
  color: var(--se-text-1);
}

.num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}

.issue-tag {
  margin: 2px 4px 2px 0;
}
</style>
