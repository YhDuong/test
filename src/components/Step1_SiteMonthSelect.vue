<template>
  <AppStepCard
    :step="1"
    title-key="step1.title"
    :status="step1Status"
    :disabled="!isEnabled && step1Status !== 'loading' && step1Status !== 'success'"
    :error="step1Status === 'failed' ? step1Error : ''"
  >
    <div class="form-grid">
      <div class="field">
        <label class="field-label">{{ $t('step1.siteLabel') }}</label>
        <el-select
          v-model="localSite"
          :placeholder="$t('step1.sitePlaceholder')"
          :disabled="step1Status === 'loading' || step1Status === 'success'"
          filterable
          class="field-control"
        >
          <el-option
            v-for="site in sites"
            :key="site.siteCode"
            :label="`${site.siteName} · ${site.siteCode} (${site.countryCode})`"
            :value="site.siteCode"
          />
        </el-select>
      </div>

      <div class="field">
        <label class="field-label">{{ $t('step1.monthLabel') }}</label>
        <el-date-picker
          v-model="localMonth"
          type="month"
          :placeholder="$t('step1.monthPlaceholder')"
          :disabled="step1Status === 'loading' || step1Status === 'success'"
          format="YYYY-MM"
          value-format="YYYY-MM"
          class="field-control"
        />
      </div>
    </div>

    <el-alert
      v-if="sitesError"
      class="sites-error"
      type="warning"
      :closable="false"
      show-icon
      :title="$t('step1.sitesLoadFailed')"
    />

    <div class="actions">
      <el-button
        type="primary"
        :loading="step1Status === 'loading'"
        :disabled="!isEnabled"
        @click="handleCreateBatch"
      >
        {{ step1Status === 'loading' ? $t('step1.creating') : $t('step1.createBatch') }}
      </el-button>
    </div>

    <el-alert
      v-if="step1Status === 'success' && batchInfo"
      type="success"
      :closable="false"
      show-icon
    >
      <template #title>
        {{ $t('step1.batchCreated') }} <strong class="mono">{{ batchInfo.batchId }}</strong>
      </template>
    </el-alert>

    <template #error-action>
      <el-button size="small" @click="handleCreateBatch">
        {{ $t('generic.retry') }}
      </el-button>
    </template>
  </AppStepCard>
</template>

<script setup lang="ts">
import { ref, watch, computed, onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useI18n } from 'vue-i18n'
import AppStepCard from '@/components/AppStepCard.vue'
import { useBatchWorkflowStore } from '@/stores/batchWorkflow'
import { createBatch, listSites, type SiteConfig } from '@/services/api'

const { t } = useI18n()
const store = useBatchWorkflowStore()
const {
  step1Status, selectedSite, selectedMonth,
  batchInfo, step1Error,
} = storeToRefs(store)
const { setStep1Loading, setStep1Success, setStep1Error } = store

const isEnabled = computed(() =>
  step1Status.value === 'idle' || step1Status.value === 'failed'
)
const localSite = ref(selectedSite.value)
const localMonth = ref(selectedMonth.value)

const sites = ref<SiteConfig[]>([])
const sitesError = ref(false)

onMounted(async () => {
  try {
    sites.value = await listSites()
  } catch {
    sitesError.value = true
  }
})

watch([localSite, localMonth], ([site, month]) => {
  selectedSite.value = site
  selectedMonth.value = month
})

async function handleCreateBatch() {
  if (!localSite.value || !localMonth.value) {
    setStep1Error(t('step1.pleaseSelect'))
    return
  }
  try {
    setStep1Loading()
    const info = await createBatch(localSite.value, localMonth.value)
    setStep1Success(info)
  } catch (e: any) {
    setStep1Error(e?.response?.data?.error || e?.message || String(e))
  }
}
</script>

<style scoped>
.form-grid {
  display: flex;
  gap: var(--se-gap-5);
  flex-wrap: wrap;
  margin-bottom: var(--se-gap-4);
}

.field {
  display: flex;
  flex-direction: column;
  gap: var(--se-gap-2);
}

.field-label {
  font-size: 13px;
  font-weight: 500;
  color: var(--se-text-3);
}

.field-control {
  width: 280px;
}

.sites-error {
  margin-bottom: var(--se-gap-4);
}

.actions {
  display: flex;
  gap: var(--se-gap-2);
}

@media (max-width: 600px) {
  .field-control {
    width: 100%;
  }

  .field {
    flex: 1 1 100%;
  }
}
</style>
