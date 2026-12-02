import { expect, test } from 'claude-code/testing'

import { parseAccountUsage } from '../src/domain/account-usage'
import { BAND, SESSION_ID, USAGE, stubEngine } from './engine-stubs'

const body = (fiveHour: number, sevenDay: number) =>
  JSON.stringify({
    five_hour: { utilization: fiveHour, resets_at: '2099-11-27T15:09:59.898932+00:00' },
    seven_day: { utilization: sevenDay, resets_at: '2099-12-02T16:59:59.898953+00:00' },
    seven_day_opus: null,
    extra_usage: { is_enabled: false },
  })

async function texts(view: { findAll: (query: { type: 'Text' }) => Promise<{ text: string }[]> }): Promise<string[]> {
  return (await view.findAll({ type: 'Text' })).map(found => found.text)
}

test('the account usage answer becomes one rate-limit window per reported window', () => {
  expect(parseAccountUsage(body(3, 39))).toEqual([
    { kind: 'five_hour', percentUsed: 3, resetsAt: '2099-11-27T15:09:59.898932+00:00' },
    { kind: 'seven_day', percentUsed: 39, resetsAt: '2099-12-02T16:59:59.898953+00:00' },
  ])
  expect(parseAccountUsage('not json')).toBeUndefined()
  expect(parseAccountUsage('{"five_hour":null}')).toBeUndefined()
})

test('each refresh reads the account usage as /usage shows it, once a minute, and a response does not replace it', async ($, on) => {
  const usage = { fiveHour: 3, sevenDay: 39 }
  const fetched: { url: string; auth?: string }[] = []
  const { clock } = stubEngine(on, { id: SESSION_ID })
  on('session.authorize', () => ({ value: { handle: 'handle-1', kind: 'bearer' as const } }))
  on('http.fetch', (_, e) => {
    fetched.push({ url: e.url, auth: e.init?.auth })
    return { value: { status: 200, ok: true, headers: {}, text: body(usage.fiveHour, usage.sevenDay) } }
  })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()

  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await texts(band)).join('')).toContain('3%')
  expect((await texts(band)).join('')).toContain('39%')
  expect(fetched).toEqual([{ url: 'https://api.anthropic.com/api/oauth/usage', auth: 'handle-1' }])

  // A response's own (lagging) windows do not replace the account's.
  await $.session.measure({ context: { tokens: 10_000, window: 200_000 }, rateLimits: [{ kind: 'five_hour', percentUsed: 1 }], changed: ['rateLimits'] })
  usage.fiveHour = 7
  await clock.advance(10_000)
  expect(fetched).toHaveLength(1)
  await clock.advance(50_000)
  expect(fetched).toHaveLength(2)
  const shown = (await texts(band)).join('')
  expect(shown).toContain('7%')
  expect(shown).not.toContain(' 1%')
  await band.unmount()
})

test('without a subscription sign-in the account usage is never fetched and the responses’ windows show', async ($, on) => {
  let fetches = 0
  const { clock } = stubEngine(on, { id: SESSION_ID })
  on('session.authorize', () => ({ value: { handle: 'key-1', kind: 'api-key' as const } }))
  on('http.fetch', () => {
    fetches += 1
    return { value: { status: 200, ok: true, headers: {}, text: body(1, 1) } }
  })

  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await $.session.measure({
    context: { tokens: 10_000, window: 200_000 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 42 }, { kind: 'seven_day', percentUsed: 17 }],
    changed: ['context', 'rateLimits'],
  })
  await $.turn.complete({ answer: 'ok', durationMs: 10, isAborted: false, turnId: 't1', reason: 'answer', usage: USAGE })
  await clock.settle()
  await clock.advance(60_000)

  expect(fetches).toBe(0)
  const band = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const shown = (await texts(band)).join('')
  expect(shown).toContain('42%')
  expect(shown).toContain('17%')
  await band.unmount()
})
