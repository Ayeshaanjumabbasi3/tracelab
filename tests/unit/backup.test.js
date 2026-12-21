import { it, expect } from 'vitest'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { account } from '../../hosting/index.js'

it('isolates identically named backups and supports restore and delete', async () => {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('hosting/drizzle/0000_learning.sql', 'utf8'))
  const env = {
    DB: {
      prepare(sql) {
        const stmt = db.prepare(sql)
        return {
          bind: (...args) => ({
            first: () => stmt.get(...args),
            run: () => stmt.run(...args),
          }),
        }
      },
    },
  }
  const origin = 'https://example.test'
  const content = JSON.stringify({ history: [] })
  function invoke(id, method, source = origin) {
    const headers = {
      origin: source,
      'x-tracelab': '1',
      'oai-authenticated-user-id': id,
    }
    const req = new Request(origin + '/api/book?profile=Learner', {
      headers,
      method,
      body: method === 'PUT' ? content : undefined,
    })
    return account(req, env)
  }
  try {
    expect((await invoke('', 'GET')).status).toBe(401)
    expect((await invoke('one', 'PUT', 'https://other.test')).status).toBe(403)
    expect((await invoke('one', 'PUT')).ok).toBe(true)
    expect((await invoke('two', 'GET')).status).toBe(404)
    expect(await (await invoke('one', 'GET')).json()).toEqual({ book: content })
    await invoke('one', 'DELETE')
    expect((await invoke('one', 'GET')).status).toBe(404)
  } finally {
    db.close()
  }
})
