/**
 * A tiny stand-in for the Supabase REST API, so the end-to-end tests run
 * against a real production build of the app with known data and no network.
 *
 * It implements only what the anonymous map flow touches:
 *   - GET /rest/v1/truck_sessions with PostgREST-style eq / in / gt / lt
 *     filters on top-level columns
 *   - empty results for every other table
 *   - "no session" for auth
 *
 * Date-window filters on starts_at are ignored on purpose. Fixtures are
 * relative to now, so honouring "today" would make the suite flaky near
 * midnight; the client's own end-time check is still exercised.
 *
 * Usage: node e2e/support/mock-supabase.mjs [port]
 */
import { createServer } from 'node:http'
import { buildSessions } from './fixtures.mjs'

const port = Number(process.argv[2] ?? process.env.MOCK_SUPABASE_PORT ?? 54329)

const IGNORED_FILTER_COLUMNS = new Set(['select', 'order', 'limit', 'offset', 'starts_at'])

/** Parses "eq.live", "in.(live,scheduled)", "gt.2025-..." into a predicate. */
function toPredicate(column, expr) {
  const dot = expr.indexOf('.')
  const op = expr.slice(0, dot)
  const raw = expr.slice(dot + 1)

  switch (op) {
    case 'eq':
      return (row) => String(row[column]) === raw
    case 'neq':
      return (row) => String(row[column]) !== raw
    case 'in': {
      const values = raw
        .replace(/^\(|\)$/g, '')
        .split(',')
        .map((v) => v.replace(/^"|"$/g, ''))
      return (row) => values.includes(String(row[column]))
    }
    case 'gt':
      return (row) => String(row[column]) > raw
    case 'gte':
      return (row) => String(row[column]) >= raw
    case 'lt':
      return (row) => String(row[column]) < raw
    case 'lte':
      return (row) => String(row[column]) <= raw
    default:
      return () => true
  }
}

function filterRows(rows, searchParams) {
  let out = rows
  for (const [column, expr] of searchParams) {
    if (IGNORED_FILTER_COLUMNS.has(column) || column.includes('.')) continue
    out = out.filter(toPredicate(column, expr))
  }
  return out
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,PATCH,DELETE,HEAD,OPTIONS',
    'access-control-expose-headers': 'content-range',
    ...headers,
  })
  res.end(body === undefined ? undefined : JSON.stringify(body))
}

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`)

  if (req.method === 'OPTIONS') return send(res, 204)
  if (url.pathname === '/health') return send(res, 200, { ok: true })

  if (url.pathname.startsWith('/auth/v1/')) {
    return send(res, 401, { code: 401, msg: 'No session in e2e mock' })
  }

  if (url.pathname.startsWith('/rest/v1/')) {
    const table = url.pathname.slice('/rest/v1/'.length)
    const rows = table === 'truck_sessions' ? filterRows(buildSessions(), url.searchParams) : []
    const range = `0-${Math.max(rows.length - 1, 0)}/${rows.length}`

    if (req.method === 'HEAD') return send(res, 200, undefined, { 'content-range': range })
    if (req.method !== 'GET') return send(res, 201, [])

    const wantsObject = (req.headers.accept ?? '').includes('vnd.pgrst.object')
    if (wantsObject) {
      return rows.length === 1
        ? send(res, 200, rows[0])
        : send(res, 406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' })
    }

    return send(res, 200, rows, { 'content-range': range })
  }

  // Realtime and storage are not mocked; the app should cope without them.
  send(res, 404, { message: 'Not mocked' })
})

server.listen(port, '127.0.0.1', () => {
  console.log(`mock supabase listening on http://127.0.0.1:${port}`)
})
