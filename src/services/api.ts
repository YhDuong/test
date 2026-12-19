import axios from 'axios'

/**
 * API 基础地址（含 /api 前缀），来自 .env.development / .env.test / .env.production。
 *
 * 跨域只由「协议 + 域名 + 端口」决定，与路径怎么写无关：
 * - 写成相对路径 `/api`：浏览器视作同源请求，由 dev server 代理或线上网关转发 → 不跨域
 * - 写成 `http://host:9999/api`：属于跨源请求，必须由后端放行 CORS，否则报跨域
 */
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 300_000,
  headers: { 'Content-Type': 'application/json' },
})

// ==================== Batch API ====================

export interface BatchInfo {
  batchId: string
  site: string
  reportMonth: string
  name: string
  status: string
  taskCount: number
  completedCount: number
  failedCount: number
  duplicateCount: number
  createdAt: string
  updatedAt: string
}

export interface UploadedFileItem {
  fileName: string
  taskId: string
  status: string
  duplicateOf: string
}

export interface UploadFilesResponse {
  batchId: string
  files: UploadedFileItem[]
}

export interface TaskInfo {
  taskId: string
  status: string
  originalFileName: string
  site: string
  reportMonth: string
  batchId: string
  fileMd5: string
  sourceTaskId: string
  reviewStatus: string
  ocrBlockCount: number
  ocrAvgConfidence: number
  overallConfidence: number
  durationMs: number
  errors: string[]
  createdAt: string
}

export interface FileReviewItem {
  fileName: string
  taskId: string
  status: string
  fileMd5: string
  contributions: ContributionRow[]
}

/** v2 行级审计视图：一张文档抽出的每一行取数结果（含 VALIDATION 对照行） */
export interface ContributionRow {
  indicatorRef: string
  name: string
  scope: string
  /** 未舍入的生效值；取数失败为 null，后端绝不填 0 */
  value: number | null
  unit: string
  role: string
  status: string
  sourceType: string
  definitionId: string
  definitionVersion: number
  periodSource: string
  bindingIssues: string[]
}

/** v2 报数视图：按 indicatorRef 聚合，值已按指标 precision/rounding 舍入 */
export interface IndicatorSummaryItem {
  indicatorRef: string
  name: string
  scope: string
  value: number
  unit: string
  contributionCount: number
  issues: string[]
}

/** scope 卡的小计：后端按 scope × unit 用 BigDecimal 求和，前端只显示不再相加 */
export interface ScopeSubtotalItem {
  scope: string
  unit: string
  totalValue: number
  indicatorCount: number
}

export interface ReviewData {
  batchId: string
  site: string
  reportMonth: string
  files: FileReviewItem[]
  indicatorSummary: IndicatorSummaryItem[]
  scopeSubtotals: ScopeSubtotalItem[]
}

// ==================== Site API ====================

export interface SiteConfig {
  siteCode: string
  countryCode: string
  languageCode: string
  currencyCode: string
  siteName: string
}

/** 获取所有站点配置 */
export async function listSites(): Promise<SiteConfig[]> {
  const { data } = await api.get<SiteConfig[]>('/sites')
  return data
}

/** 创建批次 */
export async function createBatch(site: string, reportMonth: string): Promise<BatchInfo> {
  const { data } = await api.post<BatchInfo>('/batches', { site, reportMonth })
  return data
}

/** 批量上传文件 */
export async function uploadBatchFiles(batchId: string, files: File[]): Promise<UploadFilesResponse> {
  const formData = new FormData()
  files.forEach(f => formData.append('files', f))
  const { data } = await api.post<UploadFilesResponse>(`/batches/${batchId}/files`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

/** 触发批次处理 */
export async function triggerProcess(batchId: string): Promise<BatchInfo> {
  const { data } = await api.post<BatchInfo>(`/batches/${batchId}/process`)
  return data
}

/** 查询批次详情（含 Task 列表） */
export async function getBatchDetail(batchId: string, formatted = false): Promise<{
  batch: BatchInfo
  tasks: TaskInfo[]
}> {
  const { data } = await api.get(`/batches/${batchId}`, { params: { formatted } })
  return data
}

/** 获取批次分析结果预览 */
export async function getBatchReview(batchId: string, formatted = true): Promise<ReviewData> {
  const { data } = await api.get(`/batches/${batchId}/review`, { params: { formatted } })
  return data
}

/** 获取批次列表 */
export async function listBatches(): Promise<BatchInfo[]> {
  const { data } = await api.get<BatchInfo[]>('/batches')
  return data
}

/** 删除批次 */
export async function deleteBatch(batchId: string): Promise<void> {
  await api.delete(`/batches/${batchId}`)
}

// ==================== RPA Handoff API ====================
// 真实后端 RpaTaskController（M1-lite）。

export interface RpaTaskCreated {
  taskId: string
  token: string
}

export type RpaTaskStatusValue = 'CREATED' | 'EXECUTING' | 'DONE' | 'FAILED' | string

export interface RpaTaskResult {
  ok: boolean
  error?: string
  title?: string
  url?: string
  rows?: string[]
  shots?: string[]
}

export interface RpaTaskStatus {
  taskId: string
  status: RpaTaskStatusValue
  log: string[]
  result: RpaTaskResult | null
}

/** 创建 RPA 填报任务，返回一次性 token；带 batchId 时服务端 payload 内嵌 FillPlan */
export async function createRpaTask(batchId?: string): Promise<RpaTaskCreated> {
  const { data } = await api.post<RpaTaskCreated>('/rpa/task', { batchId: batchId ?? '' })
  return data
}

/** 批次填报状态口径：NONE=未填报 / CREATED=已发起待执行 / EXECUTING=填报中 / DONE=已完成 / FAILED=失败 */
export type RpaFillState = 'NONE' | 'CREATED' | 'EXECUTING' | 'DONE' | 'FAILED'

export interface RpaFillStatus {
  status: RpaFillState
  taskId?: string
  createdAt?: string
  finishedAt?: string
  error?: string
}

/** 单批次填报状态（由服务端留痕表派生） */
export async function getRpaFillStatus(batchId: string): Promise<RpaFillStatus> {
  const { data } = await api.get<RpaFillStatus>(`/rpa/fill-status/${batchId}`)
  return data
}

/** 全部批次的填报状态映射（批次列表用） */
export async function getRpaFillStatuses(): Promise<Record<string, RpaFillStatus>> {
  const { data } = await api.get<Record<string, RpaFillStatus>>('/rpa/fill-statuses')
  return data
}

/** 轮询 RPA 任务状态（含日志与结果） */
export async function getRpaTaskStatus(taskId: string): Promise<RpaTaskStatus> {
  const { data } = await api.get<RpaTaskStatus>(`/rpa/task/${taskId}`)
  return data
}

/** RPA 执行截图访问 URL（跟随 API_BASE_URL，相对路径时经代理转发） */
export function getRpaShotUrl(name: string): string {
  return `${API_BASE_URL}/rpa/shots/${encodeURIComponent(name)}`
}

// ==================== File URL Helpers ====================

/** 获取任务原始文件的访问 URL（后端需提供 /api/tasks/{taskId}/file 端点） */
export function getTaskFileUrl(taskId: string): string {
  return `${API_BASE_URL}/tasks/${taskId}/file`
}

export function isPdfFile(fileName: string): boolean {
  return /\.pdf$/i.test(fileName)
}

export function isImageFile(fileName: string): boolean {
  return /\.(png|jpg|jpeg|bmp|webp)$/i.test(fileName)
}

export function isExcelFile(fileName: string): boolean {
  return /\.(xlsx|xls)$/i.test(fileName)
}

export default api
