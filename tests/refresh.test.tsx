import { expect, test } from 'claude-code/testing'

import { secondsToRefresh } from '../src/collectors/refresh.collector'
import { BAND, SESSION_ID, stubEngine } from './engine-stubs'

async function texts(view: { findAll: (query: { type: 'Text' }) => Promise<{ text: string }[]> }): Promise<string[]> {
  return (await view.findAll({ type: 'Text' })).map(found => found.text)
}

// The value printed right after a band label.
const after = (lines: string[], label: string) => lines[lines.findIndex(text => text.trim() === label) + 1]

// Four rows in the table take 3 + 2 × 4 + 1 = 12 lines; the footer needs one more.
const ROOMY = { ...BAND, props: { ...BAND.props, maxRows: 13 } }

test('the countdown reads whole seconds from 60 down to 1', () => {
  expect(secondsToRefresh(undefined, 0)).toBeUndefined()
  expect(secondsToRefresh(60_000, 0)).toBe(60)
  expect(secondsToRefresh(60_000, 1)).toBe(60)
  expect(secondsToRefresh(60_000, 1_000)).toBe(59)
  expect(secondsToRefresh(60_000, 59_999)).toBe(1)
  expect(secondsToRefresh(60_000, 60_500)).toBe(1)
  expect(secondsToRefresh(60_000, -5_000)).toBe(60)
})

test('the band counts down to the next refresh, changes every field together at it, and starts over',async ($, on) => {
  const session = { id: SESSION_ID, costUsd: 1 }
  const { clock } = stubEngine(on, session)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()

  const band = await $.ui.mount({ ...ROOMY, surface: 'terminal' })
  expect(after(await texts(band), 'refresh')).toBe('60s')
  await clock.advance(3_000)
  expect(after(await texts(band), 'refresh')).toBe('57s')
  session.costUsd = 2
  await $.turn.start({ text: 'go', turnId: 't1' })
  await clock.advance(56_000)
  expect(after(await texts(band), 'refresh')).toBe('1s')
  // No field changes before the refresh: not the cost, not the turn that started.
  expect(after(await texts(band), 'cost')).toBe('$1.00')
  expect(after(await texts(band), 'turns')).toBe('0')
  await clock.advance(1_000)
  expect(after(await texts(band), 'refresh')).toBe('60s')
  expect(after(await texts(band), 'cost')).toBe('$2.00')
  expect(after(await texts(band), 'turns')).toBe('1')
  await band.unmount()
})

test('the footer needs a line of its own; with no room left it leaves and the rows stay', async ($, on) => {
  const { clock } = stubEngine(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()
  const roomy = await $.ui.mount({ ...ROOMY, surface: 'terminal' })
  expect(await texts(roomy)).toContain('refresh ')
  await roomy.unmount()
  const tight = await $.ui.mount({ ...BAND, props: { ...BAND.props, maxRows: 12 }, surface: 'terminal' })
  expect(await texts(tight)).not.toContain('refresh ')
  await tight.unmount()
  const bare = await $.ui.mount({ ...BAND, props: { ...BAND.props, maxRows: 4 }, surface: 'terminal' })
  expect(await texts(bare)).not.toContain('refresh ')
  await bare.unmount()
  const desktop = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await texts(desktop)).toContain('refresh ')
  await desktop.unmount()
})
