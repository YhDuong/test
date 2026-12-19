<template>
  <section class="step-card" :class="{ disabled }">
    <div class="step-title">
      <span class="step-number" :class="numberClass">{{ step }}</span>
      <span class="step-title-text">{{ $t(titleKey) }}</span>
      <AppStatusTag class="status-tag" :status="tagStatus" />
    </div>

    <slot />

    <div v-if="error" class="step-error">
      <el-alert type="error" :closable="false" show-icon :title="error" />
      <slot name="error-action" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import AppStatusTag from '@/components/AppStatusTag.vue'

const props = withDefaults(
  defineProps<{
    step: number
    titleKey: string
    status: 'idle' | 'loading' | 'success' | 'failed'
    /** 状态标签使用的状态码（默认同 status），如 pending */
    tagStatus?: string
    disabled?: boolean
    error?: string
  }>(),
  { disabled: false, error: '' },
)

const tagStatus = computed(() => props.tagStatus ?? props.status)

const numberClass = computed(() => ({
  completed: props.status === 'success',
  failed: props.status === 'failed',
}))
</script>

<style scoped>
.step-title-text {
  font-size: 16px;
  font-weight: 600;
  color: var(--se-text-1);
}
</style>
