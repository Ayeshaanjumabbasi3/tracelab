// Only run at a Sites origin where the hosting layer supplies authenticated identity.
const response = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  })
export async function account(req, env) {
  const owner = req.headers.get('oai-authenticated-user-id')
  if (!owner) return response({ error: 'Sign in to your account.' }, 401)
  const url = new URL(req.url)
  const profile = url.searchParams.get('profile')?.trim()
  if (!profile || !/^[A-Za-z][A-Za-z0-9 _-]{0,29}$/.test(profile))
    return response({ error: 'Choose a nickname.' }, 400)
  const query = (sql) => env.DB.prepare(sql).bind(owner, profile)
  if (req.method === 'GET') {
    const row = await query(
      'SELECT content FROM study_books WHERE owner=? AND nickname=?',
    ).first()
    return row
      ? response({ book: row.content })
      : response({ error: 'No backup for this nickname.' }, 404)
  }
  if (
    req.headers.get('origin') !== url.origin ||
    req.headers.get('x-tracelab') !== '1'
  )
    return response({ error: 'Use this site to make changes.' }, 403)
  if (req.method === 'DELETE') {
    await query('DELETE FROM study_books WHERE owner=? AND nickname=?').run()
    return response({ ok: true })
  }
  if (req.method !== 'PUT')
    return response({ error: 'Unsupported method.' }, 405)
  if (Number(req.headers.get('content-length')) > 800000)
    return response({ error: 'Backup too large.' }, 413)
  const content = await req.text()
  if (content.length > 800000)
    return response({ error: 'Backup too large.' }, 413)
  try {
    if (!Array.isArray(JSON.parse(content).history)) throw new Error('Expected study history.')
  } catch {
    return response({ error: 'Invalid data.' }, 400)
  }
  await env.DB.prepare(
    'INSERT INTO study_books (owner,nickname,content) VALUES (?,?,?) ON CONFLICT(owner,nickname) DO UPDATE SET content=excluded.content',
  )
    .bind(owner, profile, content)
    .run()
  return response({ ok: true })
}
export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/book') return account(request, env)
    if (pathname === '/' || pathname === '/index.html')
      return new Response('__HTML_ENTRY__', {
        headers: { 'content-type': 'text/html; charset=utf-8' },
      })
    return env.ASSETS.fetch(request)
  },
}
