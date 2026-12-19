import type {
  BatchInfo,
  ContributionRow,
  FileReviewItem,
  IndicatorSummaryItem,
  ReviewData,
  ScopeSubtotalItem,
  SiteConfig,
  TaskInfo,
} from '../src/services/api'

/** Mapping 全称（来自 Mapping_Instruction_1202.xlsx Template 页） */
export const INDICATOR = {
  gas: {
    indicatorRef: 'n_gas_volume',
    name: 'Amount of Natural Gas consumed (Unit: Volume)',
    scope: '1, Stationary Combustion',
    unit: 'm³',
  },
  electricity: {
    indicatorRef: 'cn2electricity',
    name: 'Consumption of electricity from grid',
    scope: '2, Electricity and heating',
    unit: 'KWh',
  },
} as const

export const DEMO_SITE_CODE = 'Sgh - (UAES) - Shanghai'
export const DEMO_SITE_NAME = 'UAES Shanghai'
export const DEMO_REPORT_MONTH = '2026-11'
export const DEMO_BATCH_ID = 'bat-65cbbc72'

export const MOCK_SITES: SiteConfig[] = [
  { siteCode: DEMO_SITE_CODE, countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: DEMO_SITE_NAME },
  { siteCode: 'Chongqing', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBHP Chongqing' },
  { siteCode: 'Chengdu', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'BSH Chengdu' },
  { siteCode: 'WuXi', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBCD WuXi' },
  { siteCode: 'Shanghai', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBCN' },
  { siteCode: 'Nanjing EA', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'BSH Nanjing EA' },
  { siteCode: 'Campinas', countryCode: 'BR', languageCode: 'pt', currencyCode: 'BRL', siteName: 'RBLA Campinas' },
]

/** 同事流程截图中的 6 个附件及识别结果 */
export interface DemoEvidenceFile {
  fileName: string
  taskId: string
  kind: 'gas' | 'electricity'
  value: number
  fileMd5: string
}

export const DEMO_EVIDENCE_FILES: DemoEvidenceFile[] = [
  {
    fileName: '2026.10天燃气费（食堂）.pdf',
    taskId: '032e5229',
    kind: 'gas',
    value: 11897,
    fileMd5: '032e5229a1b2c3d4',
  },
  {
    fileName: '10月用电量-金海园.pdf',
    taskId: '20011090',
    kind: 'electricity',
    value: 27035,
    fileMd5: '20011090e5f60718',
  },
  {
    fileName: '2026.10上海厂电费.pdf',
    taskId: '6aecb93b',
    kind: 'electricity',
    value: 6013770,
    fileMd5: '6aecb93b11223344',
  },
  {
    fileName: '2026.10天然气费（能源中心1）.pdf',
    taskId: '94e27984',
    kind: 'gas',
    value: 15500,
    fileMd5: '94e2798455667788',
  },
  {
    fileName: '10月用电量-5G.pdf',
    taskId: 'aa3f51ab',
    kind: 'electricity',
    value: 49613.15,
    fileMd5: 'aa3f51ab99aabbcc',
  },
  {
    fileName: '2026.10天然气费（能源中心2）.pdf',
    taskId: 'aae34b3d',
    kind: 'gas',
    value: 3877,
    fileMd5: 'aae34b3ddeeff001',
  },
]

function nowIso(offsetMs = 0): string {
  return new Date(Date.now() + offsetMs).toISOString()
}

export function contribution(
  partial: Partial<ContributionRow> & Pick<ContributionRow, 'indicatorRef' | 'name' | 'value' | 'unit' | 'scope'>,
): ContributionRow {
  return {
    role: 'DIRECT',
    status: 'COMPLETED',
    sourceType: 'INVOICE',
    definitionId: `DEF-${partial.indicatorRef}`,
    definitionVersion: 1,
    periodSource: 'BATCH_PERIOD',
    bindingIssues: [],
    ...partial,
  }
}

export function contributionForEvidence(file: DemoEvidenceFile): ContributionRow {
  const meta = INDICATOR[file.kind]
  return contribution({
    indicatorRef: meta.indicatorRef,
    name: meta.name,
    scope: meta.scope,
    value: file.value,
    unit: meta.unit,
  })
}

/** 修复上传链路里可能残留的 UTF-8 误读乱码 */
export function normalizeDemoFileName(fileName: string): string {
  if (/[\u4e00-\u9fff]/.test(fileName)) return fileName
  try {
    const recovered = Buffer.from(fileName, 'latin1').toString('utf8')
    if (/[\u4e00-\u9fff]/.test(recovered) && !recovered.includes('\uFFFD')) return recovered
  } catch {
    // keep original
  }
  return fileName
}

/** 按文件名匹配同事流程中的识别结果；匹配不到则按关键字兜底 */
export function recognizeFile(fileName: string, indexHint = -1): DemoEvidenceFile {
  const normalized = normalizeDemoFileName(fileName)
  const exact = DEMO_EVIDENCE_FILES.find((f) => f.fileName === normalized || f.fileName === fileName)
  if (exact) return { ...exact, fileName: exact.fileName }

  const name = normalized
  const lower = name.toLowerCase()
  if (name.includes('食堂')) {
    return { ...DEMO_EVIDENCE_FILES[0], fileName: DEMO_EVIDENCE_FILES[0].fileName }
  }
  if (name.includes('金海园')) {
    return { ...DEMO_EVIDENCE_FILES[1], fileName: DEMO_EVIDENCE_FILES[1].fileName }
  }
  if (name.includes('上海厂')) {
    return { ...DEMO_EVIDENCE_FILES[2], fileName: DEMO_EVIDENCE_FILES[2].fileName }
  }
  if (name.includes('能源中心1') || name.includes('能源中心 1')) {
    return { ...DEMO_EVIDENCE_FILES[3], fileName: DEMO_EVIDENCE_FILES[3].fileName }
  }
  if (name.includes('5G') || name.includes('5g')) {
    return { ...DEMO_EVIDENCE_FILES[4], fileName: DEMO_EVIDENCE_FILES[4].fileName }
  }
  if (name.includes('能源中心2') || name.includes('能源中心 2')) {
    return { ...DEMO_EVIDENCE_FILES[5], fileName: DEMO_EVIDENCE_FILES[5].fileName }
  }
  if (lower.includes('gas') || name.includes('天然气') || name.includes('燃气')) {
    return {
      fileName: name,
      taskId: `mock-${Date.now().toString(36)}`,
      kind: 'gas',
      value: 1000,
      fileMd5: Math.random().toString(16).slice(2, 18),
    }
  }

  // 演示兜底：上传数量与示例一致时，按顺序套用同事流程识别结果
  if (indexHint >= 0 && indexHint < DEMO_EVIDENCE_FILES.length) {
    return { ...DEMO_EVIDENCE_FILES[indexHint], fileName: DEMO_EVIDENCE_FILES[indexHint].fileName }
  }

  return {
    fileName: name,
    taskId: `mock-${Date.now().toString(36)}`,
    kind: 'electricity',
    value: 1000,
    fileMd5: Math.random().toString(16).slice(2, 18),
  }
}

function buildSummary(files: FileReviewItem[]): {
  indicatorSummary: IndicatorSummaryItem[]
  scopeSubtotals: ScopeSubtotalItem[]
} {
  const summaryMap = new Map<string, IndicatorSummaryItem>()
  for (const file of files) {
    for (const row of file.contributions) {
      const prev = summaryMap.get(row.indicatorRef)
      if (!prev) {
        summaryMap.set(row.indicatorRef, {
          indicatorRef: row.indicatorRef,
          name: row.name,
          scope: row.scope,
          value: row.value ?? 0,
          unit: row.unit,
          contributionCount: 1,
          issues: [...(row.bindingIssues ?? [])],
        })
      } else {
        prev.value += row.value ?? 0
        prev.contributionCount += 1
        prev.issues = [...new Set([...prev.issues, ...(row.bindingIssues ?? [])])]
      }
    }
  }
  const indicatorSummary = [...summaryMap.values()]
  const scopeSubtotals: ScopeSubtotalItem[] = indicatorSummary.map((item) => ({
    scope: item.scope,
    unit: item.unit,
    totalValue: item.value,
    indicatorCount: 1,
  }))
  return { indicatorSummary, scopeSubtotals }
}

export function createSeedBatch(): BatchInfo {
  return {
    batchId: DEMO_BATCH_ID,
    site: DEMO_SITE_CODE,
    reportMonth: DEMO_REPORT_MONTH,
    name: `${DEMO_SITE_CODE} / ${DEMO_REPORT_MONTH}`,
    status: 'COMPLETED',
    taskCount: DEMO_EVIDENCE_FILES.length,
    completedCount: DEMO_EVIDENCE_FILES.length,
    failedCount: 0,
    duplicateCount: 0,
    createdAt: nowIso(-90000000),
    updatedAt: nowIso(-80000000),
  }
}

export function createSeedTasks(batchId: string): TaskInfo[] {
  return DEMO_EVIDENCE_FILES.map((file, index) => ({
    taskId: file.taskId,
    status: 'COMPLETED',
    originalFileName: file.fileName,
    site: DEMO_SITE_CODE,
    reportMonth: DEMO_REPORT_MONTH,
    batchId,
    fileMd5: file.fileMd5,
    sourceTaskId: '',
    reviewStatus: 'DONE',
    ocrBlockCount: 20 + index * 4,
    ocrAvgConfidence: 0.93,
    overallConfidence: 0.91,
    durationMs: 4000 + index * 500,
    errors: [],
    createdAt: nowIso(-86400000 + index * 1000),
  }))
}

export function createSeedReview(batchId: string): ReviewData {
  const files: FileReviewItem[] = DEMO_EVIDENCE_FILES.map((file) => ({
    fileName: file.fileName,
    taskId: file.taskId,
    status: 'COMPLETED',
    fileMd5: file.fileMd5,
    contributions: [contributionForEvidence(file)],
  }))
  const { indicatorSummary, scopeSubtotals } = buildSummary(files)
  return {
    batchId,
    site: DEMO_SITE_CODE,
    reportMonth: DEMO_REPORT_MONTH,
    files,
    indicatorSummary,
    scopeSubtotals,
  }
}

export function buildReviewFromFileNames(
  batchId: string,
  site: string,
  reportMonth: string,
  items: { fileName: string; taskId: string; fileMd5: string }[],
): ReviewData {
  const useIndexFallback = items.length === DEMO_EVIDENCE_FILES.length
  const files: FileReviewItem[] = items.map((item, index) => {
    const recognized = recognizeFile(item.fileName, useIndexFallback ? index : -1)
    const displayName = recognized.fileName || normalizeDemoFileName(item.fileName)
    return {
      fileName: displayName,
      taskId: item.taskId,
      status: 'COMPLETED',
      fileMd5: item.fileMd5,
      contributions: [
        contributionForEvidence({
          ...recognized,
          fileName: displayName,
        }),
      ],
    }
  })
  const { indicatorSummary, scopeSubtotals } = buildSummary(files)
  return {
    batchId,
    site,
    reportMonth,
    files,
    indicatorSummary,
    scopeSubtotals,
  }
}
