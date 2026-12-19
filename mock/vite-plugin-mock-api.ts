import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import type { Plugin, Connect } from 'vite'
import { DEMO_EVIDENCE_FILES, MOCK_SITES } from './demo-data'
import {
  advanceMockProcess,
  createMockBatch,
  createMockRpaTask,
  deleteMockBatch,
  getMockBatch,
  getMockRpaTask,
  listMockBatches,
  listMockFillStatuses,
  triggerMockProcess,
  uploadMockFiles,
} from './store'

const MOCK_DIR = path.dirname(fileURLToPath(import.meta.url))
const DEMO_FILES_DIR = path.join(MOCK_DIR, 'demo-files')

function sendJson(res: Connect.ServerResponse, status: number, body: unknown) {
  const payload = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Content-Length', Buffer.byteLength(payload))
  res.end(payload)
}

function sendText(res: Connect.ServerResponse, status: number, body: string, type = 'text/plain') {
  res.statusCode = status
  res.setHeader('Content-Type', `${type}; charset=utf-8`)
  res.end(body)
}

async function readRaw(req: Connect.IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
  }
  return Buffer.concat(chunks)
}

async function readJson<T = any>(req: Connect.IncomingMessage): Promise<T> {
  const raw = await readRaw(req)
  if (!raw.length) return {} as T
  return JSON.parse(raw.toString('utf8')) as T
}

/** 浏览器 multipart 常把 UTF-8 文件名按字节塞进 header；用 latin1 读出后再转回 utf8 */
function decodeMultipartFileName(raw: string): string {
  let name = raw.trim().replace(/^["']|["']$/g, '')
  if (/^UTF-8''/i.test(name)) {
    try {
      return decodeURIComponent(name.replace(/^UTF-8''/i, ''))
    } catch {
      name = name.replace(/^UTF-8''/i, '')
    }
  }
  try {
    name = decodeURIComponent(name)
  } catch {
    // keep
  }
  // 已是正常中文
  if (/[\u4e00-\u9fff]/.test(name)) return name

  // UTF-8 字节被当成 latin1 字符 → 转回 Buffer 再按 utf8 解码
  const recovered = Buffer.from(name, 'latin1').toString('utf8')
  if (recovered && !recovered.includes('\uFFFD') && (/[\u4e00-\u9fff]/.test(recovered) || recovered.endsWith('.pdf'))) {
    return recovered
  }
  return name
}

/** 从 multipart 里提取原始文件名（正确处理中文 UTF-8） */
function extractFileNames(buffer: Buffer, contentType: string | undefined): string[] {
  const names: string[] = []
  const text = buffer.toString('latin1')
  const dispositionParts = text.split(/Content-Disposition:/i).slice(1)

  for (const part of dispositionParts) {
    if (!/name\s*=\s*"?files"?/i.test(part) && !/filename/i.test(part)) continue

    const star = part.match(/filename\*\s*=\s*([^;\r\n]+)/i)
    const plain = part.match(/filename\s*=\s*("(?:\\.|[^"])*"|[^;\r\n]+)/i)
    let raw = ''
    if (star?.[1]) {
      raw = star[1].trim().replace(/^["']|["']$/g, '')
      try {
        raw = decodeURIComponent(raw.replace(/^UTF-8''/i, ''))
      } catch {
        raw = decodeMultipartFileName(raw)
      }
    } else if (plain?.[1]) {
      raw = decodeMultipartFileName(plain[1])
    }
    if (raw) names.push(raw)
  }

  if (names.length) return names

  // 退化：按 boundary 块数估算
  const boundary = contentType?.match(/boundary=(.+)$/i)?.[1]
  if (!boundary) return ['demo-upload.pdf']
  const parts = text.split(`--${boundary}`).length - 2
  const count = Math.max(1, parts)
  return Array.from({ length: count }, (_, i) => `demo-upload-${i + 1}.pdf`)
}

function matchPath(urlPath: string, pattern: string): Record<string, string> | null {
  const urlParts = urlPath.split('/').filter(Boolean)
  const patParts = pattern.split('/').filter(Boolean)
  if (urlParts.length !== patParts.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < patParts.length; i++) {
    const p = patParts[i]
    const u = urlParts[i]
    if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(u)
    else if (p !== u) return null
  }
  return params
}

async function handleApi(
  req: Connect.IncomingMessage,
  res: Connect.ServerResponse,
  url: URL,
): Promise<boolean> {
  const method = (req.method || 'GET').toUpperCase()
  const path = url.pathname.replace(/\/+$/, '') || '/'

  // GET /api/sites
  if (method === 'GET' && path === '/api/sites') {
    sendJson(res, 200, MOCK_SITES)
    return true
  }

  // GET /api/batches
  if (method === 'GET' && path === '/api/batches') {
    sendJson(res, 200, listMockBatches())
    return true
  }

  // POST /api/batches
  if (method === 'POST' && path === '/api/batches') {
    const body = await readJson<{ site?: string; reportMonth?: string }>(req)
    if (!body.site || !body.reportMonth) {
      sendJson(res, 400, { error: 'site and reportMonth are required' })
      return true
    }
    sendJson(res, 200, createMockBatch(body.site, body.reportMonth))
    return true
  }

  // DELETE /api/batches/:batchId
  {
    const params = matchPath(path, '/api/batches/:batchId')
    if (method === 'DELETE' && params) {
      if (!deleteMockBatch(params.batchId)) {
        sendJson(res, 404, { error: 'Batch not found' })
        return true
      }
      res.statusCode = 204
      res.end()
      return true
    }
  }

  // GET /api/batches/:batchId
  {
    const params = matchPath(path, '/api/batches/:batchId')
    if (method === 'GET' && params) {
      const record = advanceMockProcess(params.batchId) ?? getMockBatch(params.batchId)
      if (!record) {
        sendJson(res, 404, { error: 'Batch not found' })
        return true
      }
      sendJson(res, 200, { batch: record.batch, tasks: record.tasks })
      return true
    }
  }

  // POST /api/batches/:batchId/files
  {
    const params = matchPath(path, '/api/batches/:batchId/files')
    if (method === 'POST' && params) {
      const record = getMockBatch(params.batchId)
      if (!record) {
        sendJson(res, 404, { error: 'Batch not found' })
        return true
      }
      const raw = await readRaw(req)
      const names = extractFileNames(raw, req.headers['content-type'])
      const files = uploadMockFiles(params.batchId, names)
      sendJson(res, 200, { batchId: params.batchId, files })
      return true
    }
  }

  // POST /api/batches/:batchId/process
  {
    const params = matchPath(path, '/api/batches/:batchId/process')
    if (method === 'POST' && params) {
      try {
        sendJson(res, 200, triggerMockProcess(params.batchId))
      } catch (e: any) {
        sendJson(res, 404, { error: e?.message || 'Batch not found' })
      }
      return true
    }
  }

  // GET /api/batches/:batchId/review
  {
    const params = matchPath(path, '/api/batches/:batchId/review')
    if (method === 'GET' && params) {
      const record = getMockBatch(params.batchId)
      if (!record) {
        sendJson(res, 404, { error: 'Batch not found' })
        return true
      }
      if (!record.review) {
        sendJson(res, 400, { error: 'Review not ready' })
        return true
      }
      sendJson(res, 200, record.review)
      return true
    }
  }

  // GET /api/rpa/fill-statuses
  if (method === 'GET' && path === '/api/rpa/fill-statuses') {
    sendJson(res, 200, listMockFillStatuses())
    return true
  }

  // GET /api/rpa/fill-status/:batchId
  {
    const params = matchPath(path, '/api/rpa/fill-status/:batchId')
    if (method === 'GET' && params) {
      const record = getMockBatch(params.batchId)
      if (!record) {
        sendJson(res, 404, { error: 'Batch not found' })
        return true
      }
      sendJson(res, 200, record.fillStatus)
      return true
    }
  }

  // POST /api/rpa/task
  if (method === 'POST' && path === '/api/rpa/task') {
    const body = await readJson<{ batchId?: string }>(req)
    try {
      sendJson(res, 200, createMockRpaTask(body.batchId || ''))
    } catch (e: any) {
      sendJson(res, e?.statusCode || 400, { error: e?.message || 'Failed to create RPA task' })
    }
    return true
  }

  // GET /api/rpa/task/:taskId
  {
    const params = matchPath(path, '/api/rpa/task/:taskId')
    if (method === 'GET' && params) {
      const status = getMockRpaTask(params.taskId)
      if (!status) {
        sendJson(res, 404, { error: 'RPA task not found' })
        return true
      }
      sendJson(res, 200, status)
      return true
    }
  }

  // GET /api/tasks/:taskId/file — 优先返回 mock/demo-files 下的演示 PDF
  {
    const params = matchPath(path, '/api/tasks/:taskId/file')
    if (method === 'GET' && params) {
      let fileName =
        DEMO_EVIDENCE_FILES.find((f) => f.taskId === params.taskId)?.fileName

      if (!fileName) {
        for (const batch of listMockBatches()) {
          const record = getMockBatch(batch.batchId)
          const task = record?.tasks.find((t) => t.taskId === params.taskId)
          if (task) {
            fileName = task.originalFileName
            break
          }
        }
      }

      if (fileName) {
        const diskPath = path.join(DEMO_FILES_DIR, fileName)
        if (fs.existsSync(diskPath)) {
          const buf = fs.readFileSync(diskPath)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/pdf')
          res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(fileName)}`)
          res.end(buf)
          return true
        }
      }

      sendText(
        res,
        200,
        `Smart Evidence Demo Placeholder\nTask: ${params.taskId}\nFile: ${fileName || 'unknown'}`,
        'text/plain',
      )
      return true
    }
  }

  // 未匹配的 /api 请求
  if (path.startsWith('/api')) {
    sendJson(res, 404, { error: `Mock API not found: ${method} ${path}` })
    return true
  }

  return false
}

export function mockApiPlugin(enabled: boolean): Plugin {
  return {
    name: 'smart-evidence-mock-api',
    configureServer(server) {
      if (!enabled) return
      server.middlewares.use(async (req, res, next) => {
        try {
          if (!req.url || !req.url.startsWith('/api')) {
            next()
            return
          }
          const url = new URL(req.url, 'http://localhost')
          const handled = await handleApi(req, res, url)
          if (!handled) next()
        } catch (e: any) {
          sendJson(res, 500, { error: e?.message || String(e) })
        }
      })
    },
  }
}
