<template>
  <el-tag :type="tagType" size="small" effect="light" class="status-tag-item">
    {{ text }}
  </el-tag>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = withDefaults(
  defineProps<{
    /** 原始状态码，如 COMPLETED / PARTIAL / DUPLICATE */
    status: string
    /** i18n 词条前缀：status.* 或 enablonFill.* */
    prefix?: string
    /** 覆盖显示文案 */
    label?: string
  }>(),
  { prefix: 'status' },
)

const { t, te } = useI18n()

type TagType = 'success' | 'warning' | 'danger' | 'info'

const TYPE_MAP: Record<string, TagType> = {
  COMPLETED: 'success',
  DONE: 'success',
  SUCCESS: 'success',
  PROCESSING: 'warning',
  UPLOADING: 'warning',
  EXECUTING: 'warning',
  PARTIAL: 'warning',
  PENDING: 'warning',
  DUPLICATE: 'warning',
  FAILED: 'danger',
  ERROR: 'danger',
  CREATED: 'info',
  FILE_UPLOADED: 'info',
  FILES_UPLOADED: 'info',
  NONE: 'info',
  IDLE: 'info',
  LOADING: 'warning',
}

const tagType = computed<TagType>(() => TYPE_MAP[props.status?.toUpperCase()] ?? 'info')

const text = computed(() => {
  if (props.label) return props.label
  const key = `${props.prefix}.${props.status}`
  return te(key) ? t(key) : props.status
})
</script>

<style scoped>
.status-tag-item {
  font-weight: 500;
}
</style>
