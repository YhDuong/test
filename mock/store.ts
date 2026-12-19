import type {
  BatchInfo,
  RpaFillStatus,
  RpaTaskStatus,
  ReviewData,
  TaskInfo,
  UploadedFileItem,
} from '../src/services/api'
import {
  DEMO_BATCH_ID,
  createSeedBatch,
  createSeedReview,
  createSeedTasks,
} from './demo-data'

export interface MockBatchRecord {
  batch: BatchInfo
  tasks: TaskInfo[]
  files: UploadedFileItem[]
  review: ReviewData | null
  /** 触发分析后的轮询进度 0..N */
  processTick: number
  fillStatus: RpaFillStatus
}

export interface MockRpaRecord {
  status: RpaTaskStatus
  startedAt: number
  batchId: string
}

function iso(offsetMs = 0): string {
  return new Date(Date.now() + offsetMs).toISOString()
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

const batches = new Map<string, MockBatchRecord>()
const rpaTasks = new Map<string, MockRpaRecord>()

export function resetMockStore() {
  batches.clear()
  rpaTasks.clear()

  const seed = createSeedBatch()
  batches.set(seed.batchId, {
    batch: seed,
    tasks: createSeedTasks(seed.batchId),
    files: createSeedTasks(seed.batchId).map((t) => ({
      fileName: t.originalFileName,
      taskId: t.taskId,
      status: t.status,
      duplicateOf: '',
    })),
    review: createSeedReview(seed.batchId),
    processTick: 99,
    fillStatus: { status: 'NONE' },
  })
}

resetMockStore()

export function listMockBatches(): BatchInfo[] {
  return [...batches.values()]
    .map((r) => r.batch)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function getMockBatch(batchId: string): MockBatchRecord | undefined {
  return batches.get(batchId)
}

export function createMockBatch(site: string, reportMonth: string): BatchInfo {
  const batchId = uid('BAT')
  const batch: BatchInfo = {
    batchId,
    site,
    reportMonth,
    name: `${site} / ${reportMonth}`,
    status: 'CREATED',
    taskCount: 0,
    completedCount: 0,
    failedCount: 0,
    duplicateCount: 0,
    createdAt: iso(),
    updatedAt: iso(),
  }
  batches.set(batchId, {
    batch,
    tasks: [],
    files: [],
    review: null,
    processTick: 0,
    fillStatus: { status: 'NONE' },
  })
  return batch
}

export function deleteMockBatch(batchId: string): boolean {
  return batches.delete(batchId)
}

export function uploadMockFiles(batchId: string, fileNames: string[]): UploadedFileItem[] {
  const record = batches.get(batchId)
  if (!record) throw new Error('Batch not found')

  const uploaded: UploadedFileItem[] = fileNames.map((fileName) => {
    const taskId = uid('TSK')
    const item: UploadedFileItem = {
      fileName,
      taskId,
      status: 'FILE_UPLOADED',
      duplicateOf: '',
    }
    record.files.push(item)
    record.tasks.push({
      taskId,
      status: 'FILE_UPLOADED',
      originalFileName: fileName,
      site: record.batch.site,
      reportMonth: record.batch.reportMonth,
      batchId,
      fileMd5: Math.random().toString(16).slice(2, 18),
      sourceTaskId: '',
      reviewStatus: '',
      ocrBlockCount: 0,
      ocrAvgConfidence: 0,
      overallConfidence: 0,
      durationMs: 0,
      errors: [],
      createdAt: iso(),
    })
    return item
  })

  record.batch.taskCount = record.tasks.length
  record.batch.status = 'FILES_UPLOADED'
  record.batch.updatedAt = iso()
  return uploaded
}

export function triggerMockProcess(batchId: string): BatchInfo {
  const record = batches.get(batchId)
  if (!record) throw new Error('Batch not found')
  record.processTick = 0
  record.batch.status = 'PROCESSING'
  record.batch.completedCount = 0
  record.batch.failedCount = 0
  record.batch.updatedAt = iso()
  record.tasks = record.tasks.map((t) => ({ ...t, status: 'PROCESSING' }))
  record.review = null
  return record.batch
}

/** 每次详情查询推进一点“分析进度”，便于录屏展示 */
export function advanceMockProcess(batchId: string): MockBatchRecord | undefined {
  const record = batches.get(batchId)
  if (!record) return undefined
  if (record.batch.status !== 'PROCESSING') return record

  record.processTick += 1
  const total = Math.max(record.tasks.length, 1)
  const done = Math.min(total, Math.floor(record.processTick / 1))

  record.tasks = record.tasks.map((t, i) => ({
    ...t,
    status: i < done ? 'COMPLETED' : 'PROCESSING',
    durationMs: i < done ? 3000 + i * 800 : 0,
    ocrBlockCount: i < done ? 20 + i * 5 : 0,
    ocrAvgConfidence: i < done ? 0.9 : 0,
    overallConfidence: i < done ? 0.88 : 0,
    reviewStatus: i < done ? 'DONE' : '',
  }))
  record.batch.completedCount = done
  record.batch.updatedAt = iso()

  if (done >= total) {
    record.batch.status = 'COMPLETED'
    record.files = record.files.map((f) => ({ ...f, status: 'COMPLETED' }))
    record.review = buildReviewFromUploads(record)
  }
  return record
}

function buildReviewFromUploads(record: MockBatchRecord): ReviewData {
  // 新上传批次：用种子指标结构套到实际上传文件上，保证结果预览有内容可演示
  const seed = createSeedReview(DEMO_BATCH_ID)
  const files = record.tasks.map((task, index) => {
    const template = seed.files[index % seed.files.length]
    return {
      fileName: task.originalFileName,
      taskId: task.taskId,
      status: 'COMPLETED',
      fileMd5: task.fileMd5,
      contributions: template.contributions.map((c) => ({ ...c })),
    }
  })

  // 按 indicatorRef 重算汇总 & 附件关系
  const summaryMap = new Map<string, (typeof seed.indicatorSummary)[number]>()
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

  return {
    batchId: record.batch.batchId,
    site: record.batch.site,
    reportMonth: record.batch.reportMonth,
    files,
    indicatorSummary: [...summaryMap.values()],
    scopeSubtotals: seed.scopeSubtotals,
  }
}

export function createMockRpaTask(batchId: string): { taskId: string; token: string } {
  const record = batches.get(batchId)
  if (!record) throw new Error('Batch not found')
  if (record.batch.status !== 'COMPLETED' && record.batch.status !== 'PARTIAL') {
    throw Object.assign(new Error('批次未完成，不能填报'), { statusCode: 400 })
  }

  const taskId = uid('RPA')
  const token = uid('TOK')
  record.fillStatus = {
    status: 'CREATED',
    taskId,
    createdAt: iso(),
  }
  rpaTasks.set(taskId, {
    batchId,
    startedAt: Date.now(),
    status: {
      taskId,
      status: 'CREATED',
      log: ['[demo] RPA task created'],
      result: null,
    },
  })
  return { taskId, token }
}

export function getMockRpaTask(taskId: string): RpaTaskStatus | undefined {
  const rpa = rpaTasks.get(taskId)
  if (!rpa) return undefined

  const elapsed = Date.now() - rpa.startedAt
  const batch = batches.get(rpa.batchId)

  if (elapsed < 2000) {
    rpa.status = {
      ...rpa.status,
      status: 'CREATED',
      log: ['[demo] RPA task created', '[demo] Waiting for desktop client…'],
    }
  } else if (elapsed < 5000) {
    rpa.status = {
      ...rpa.status,
      status: 'EXECUTING',
      log: [
        '[demo] RPA task created',
        '[demo] Opening browser…',
        '[demo] Waiting SSO login…',
      ],
    }
    if (batch) {
      batch.fillStatus = {
        status: 'EXECUTING',
        taskId,
        createdAt: batch.fillStatus.createdAt,
      }
    }
  } else {
    rpa.status = {
      taskId,
      status: 'DONE',
      log: [
        '[demo] RPA task created',
        '[demo] Opening browser…',
        '[demo] Waiting SSO login…',
        '[demo] Fill plan applied',
        '[demo] Done',
      ],
      result: {
        ok: true,
        title: 'Enablon Demo',
        url: 'https://example.com/enablon',
        rows: ['Indicator GHG-ELEC-01 filled', 'Indicator GHG-GAS-01 filled'],
        shots: [],
      },
    }
    if (batch) {
      batch.fillStatus = {
        status: 'DONE',
        taskId,
        createdAt: batch.fillStatus.createdAt,
        finishedAt: iso(),
      }
    }
  }
  return rpa.status
}

export function listMockFillStatuses(): Record<string, RpaFillStatus> {
  const out: Record<string, RpaFillStatus> = {}
  for (const [id, record] of batches) {
    out[id] = record.fillStatus
  }
  return out
}
