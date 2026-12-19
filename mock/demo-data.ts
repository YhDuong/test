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

export const MOCK_SITES: SiteConfig[] = [
  { siteCode: 'Chongqing', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBHP Chongqing' },
  { siteCode: 'Chengdu', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'BSH Chengdu' },
  { siteCode: 'WuXi', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBCD WuXi' },
  { siteCode: 'Shanghai', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'RBCN' },
  { siteCode: 'Nanjing EA', countryCode: 'CN', languageCode: 'zh', currencyCode: 'CNY', siteName: 'BSH Nanjing EA' },
  { siteCode: 'Campinas', countryCode: 'BR', languageCode: 'pt', currencyCode: 'BRL', siteName: 'RBLA Campinas' },
]

function nowIso(offsetMs = 0): string {
  return new Date(Date.now() + offsetMs).toISOString()
}

function contribution(
  partial: Partial<ContributionRow> & Pick<ContributionRow, 'indicatorRef' | 'name' | 'value' | 'unit'>,
): ContributionRow {
  return {
    scope: partial.scope ?? 'Scope 1',
    role: partial.role ?? 'DIRECT',
    status: partial.status ?? 'COMPLETED',
    sourceType: partial.sourceType ?? 'INVOICE',
    definitionId: partial.definitionId ?? `DEF-${partial.indicatorRef}`,
    definitionVersion: partial.definitionVersion ?? 1,
    periodSource: partial.periodSource ?? 'DOCUMENT',
    bindingIssues: partial.bindingIssues ?? [],
    ...partial,
  }
}

const DEMO_BATCH_ID = 'BAT-DEMO-202512'

const demoTasks: TaskInfo[] = [
  {
    taskId: 'TSK-001',
    status: 'COMPLETED',
    originalFileName: '电费发票_2025-11_重庆.pdf',
    site: 'Chongqing',
    reportMonth: '2025-11',
    batchId: DEMO_BATCH_ID,
    fileMd5: 'a1b2c3d4e5f60718',
    sourceTaskId: '',
    reviewStatus: 'DONE',
    ocrBlockCount: 42,
    ocrAvgConfidence: 0.96,
    overallConfidence: 0.94,
    durationMs: 8200,
    errors: [],
    createdAt: nowIso(-86400000),
  },
  {
    taskId: 'TSK-002',
    status: 'COMPLETED',
    originalFileName: '天然气对账单_2025-11.xlsx',
    site: 'Chongqing',
    reportMonth: '2025-11',
    batchId: DEMO_BATCH_ID,
    fileMd5: 'f1e2d3c4b5a69780',
    sourceTaskId: '',
    reviewStatus: 'DONE',
    ocrBlockCount: 18,
    ocrAvgConfidence: 0.99,
    overallConfidence: 0.97,
    durationMs: 4500,
    errors: [],
    createdAt: nowIso(-86400000),
  },
  {
    taskId: 'TSK-003',
    status: 'COMPLETED',
    originalFileName: '危废转移联单_2025-11.pdf',
    site: 'Chongqing',
    reportMonth: '2025-11',
    batchId: DEMO_BATCH_ID,
    fileMd5: '1122334455667788',
    sourceTaskId: '',
    reviewStatus: 'DONE',
    ocrBlockCount: 27,
    ocrAvgConfidence: 0.91,
    overallConfidence: 0.89,
    durationMs: 6100,
    errors: [],
    createdAt: nowIso(-86000000),
  },
]

const demoFiles: FileReviewItem[] = [
  {
    fileName: '电费发票_2025-11_重庆.pdf',
    taskId: 'TSK-001',
    status: 'COMPLETED',
    fileMd5: 'a1b2c3d4e5f60718',
    contributions: [
      contribution({
        indicatorRef: 'GHG-ELEC-01',
        name: '外购电力消耗量',
        scope: 'Scope 2',
        value: 128450.5,
        unit: 'kWh',
      }),
      contribution({
        indicatorRef: 'GHG-ELEC-02',
        name: '外购电力间接排放',
        scope: 'Scope 2',
        value: 72.34,
        unit: 'tCO2e',
      }),
    ],
  },
  {
    fileName: '天然气对账单_2025-11.xlsx',
    taskId: 'TSK-002',
    status: 'COMPLETED',
    fileMd5: 'f1e2d3c4b5a69780',
    contributions: [
      contribution({
        indicatorRef: 'GHG-GAS-01',
        name: '天然气消耗量',
        scope: 'Scope 1',
        value: 18620,
        unit: 'm³',
      }),
      contribution({
        indicatorRef: 'GHG-ELEC-01',
        name: '外购电力消耗量',
        scope: 'Scope 2',
        value: 3200,
        unit: 'kWh',
      }),
    ],
  },
  {
    fileName: '危废转移联单_2025-11.pdf',
    taskId: 'TSK-003',
    status: 'COMPLETED',
    fileMd5: '1122334455667788',
    contributions: [
      contribution({
        indicatorRef: 'WASTE-HZ-01',
        name: '危险废物产生量',
        scope: 'Waste',
        value: 3.25,
        unit: 't',
        bindingIssues: ['PERIOD_AMBIGUOUS'],
      }),
      contribution({
        indicatorRef: 'GHG-GAS-01',
        name: '天然气消耗量',
        scope: 'Scope 1',
        value: 410,
        unit: 'm³',
      }),
    ],
  },
]

const demoSummary: IndicatorSummaryItem[] = [
  {
    indicatorRef: 'GHG-ELEC-01',
    name: '外购电力消耗量',
    scope: 'Scope 2',
    value: 131650.5,
    unit: 'kWh',
    contributionCount: 2,
    issues: [],
  },
  {
    indicatorRef: 'GHG-ELEC-02',
    name: '外购电力间接排放',
    scope: 'Scope 2',
    value: 72.34,
    unit: 'tCO2e',
    contributionCount: 1,
    issues: [],
  },
  {
    indicatorRef: 'GHG-GAS-01',
    name: '天然气消耗量',
    scope: 'Scope 1',
    value: 19030,
    unit: 'm³',
    contributionCount: 2,
    issues: [],
  },
  {
    indicatorRef: 'WASTE-HZ-01',
    name: '危险废物产生量',
    scope: 'Waste',
    value: 3.25,
    unit: 't',
    contributionCount: 1,
    issues: ['PERIOD_AMBIGUOUS'],
  },
]

const demoSubtotals: ScopeSubtotalItem[] = [
  { scope: 'Scope 1', unit: 'm³', totalValue: 19030, indicatorCount: 1 },
  { scope: 'Scope 2', unit: 'kWh', totalValue: 131650.5, indicatorCount: 1 },
  { scope: 'Scope 2', unit: 'tCO2e', totalValue: 72.34, indicatorCount: 1 },
  { scope: 'Waste', unit: 't', totalValue: 3.25, indicatorCount: 1 },
]

export function createSeedBatch(): BatchInfo {
  return {
    batchId: DEMO_BATCH_ID,
    site: 'Chongqing',
    reportMonth: '2025-11',
    name: 'Chongqing / 2025-11',
    status: 'COMPLETED',
    taskCount: 3,
    completedCount: 3,
    failedCount: 0,
    duplicateCount: 0,
    createdAt: nowIso(-90000000),
    updatedAt: nowIso(-80000000),
  }
}

export function createSeedReview(batchId: string): ReviewData {
  return {
    batchId,
    site: 'Chongqing',
    reportMonth: '2025-11',
    files: demoFiles,
    indicatorSummary: demoSummary,
    scopeSubtotals: demoSubtotals,
  }
}

export function createSeedTasks(batchId: string): TaskInfo[] {
  return demoTasks.map((t) => ({ ...t, batchId }))
}

export { DEMO_BATCH_ID }
