<template>
  <div class="lang-switch">
    <el-radio-group v-model="currentLocale" size="small" @change="handleChange">
      <el-radio-button value="zh-CN">{{ $t('lang.zh') }}</el-radio-button>
      <el-radio-button value="en">{{ $t('lang.en') }}</el-radio-button>
    </el-radio-group>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const { locale } = useI18n()
const currentLocale = ref(locale.value)

function handleChange(val: string) {
  locale.value = val
  localStorage.setItem('app-locale', val)
  // Reload to apply Element Plus locale change
  location.reload()
}
</script>

<style scoped>
.lang-switch {
  display: flex;
  align-items: center;
}
</style>
