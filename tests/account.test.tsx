import { expect, test } from 'claude-code/testing'

import { findEmail } from '../src/collectors/account.collector'
import type { InspectorState } from '../src/domain/models'
import { footerParts } from '../src/ui/above-prompt'
import { BAND, SESSION_ID, stubEngine } from './engine-stubs'

async function texts(view: { findAll: (query: { type: 'Text' }) => Promise<{ text: string }[]> }): Promise<string[]> {
  return (await view.findAll({ type: 'Text' })).map(found => found.text)
}

// The value printed right after a band label.
const after = (lines: string[], label: string) => lines[lines.findIndex(text => text.trim() === label) + 1]

const ROOMY = { ...BAND, props: { ...BAND.props, maxRows: 13 } }
const EMAIL_BLOCK = { name: 'userEmail', text: 'The address of the account is dev@example.com. Use it only to identify the person.' }

test('only the address is taken from a text', () => {
  expect(findEmail(EMAIL_BLOCK.text)).toBe('dev@example.com')
  expect(findEmail('no address here')).toBeUndefined()
})

test('the footer shows the account the engine answers, with how it signs in', async ($, on) => {
  const { clock } = stubEngine(on, { id: SESSION_ID, identity: { kind: 'claude.ai', email: 'dev@example.com' } })
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()
  const band = await $.ui.mount({ ...ROOMY, surface: 'terminal' })
  expect(after(await texts(band), 'account')).toBe('dev@example.com')
  expect(await texts(band)).toContain(' · claude.ai')
  await band.unmount()
})

test('refused by the privacy mods, the email comes from the context, which passes on unchanged', async ($, on) => {
  const { clock } = stubEngine(on)
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })
  await clock.settle()
  const band = await $.ui.mount({ ...ROOMY, surface: 'terminal' })
  expect(after(await texts(band), 'account')).toBe('—')

  const blocks = [{ name: 'currentDate', text: 'Today is 2026-12-02.' }, EMAIL_BLOCK]
  const answer = await $.prompt.context({ blocks })
  expect(answer.blocks).toEqual(blocks)
  await clock.advance(10_000)
  expect(after(await texts(band), 'account')).toBe('dev@example.com')
  await band.unmount()
})

test('on a narrow band the email is cut and the countdown stays', () => {
  const state = { refresh: { nextAt: 10_000 }, account: { email: 'someone.with.a.long.name@example.com', kind: 'claude.ai' } } as unknown as InspectorState
  const { left, right } = footerParts(state, 0, 40)
  expect(right.map(part => part.text).join('')).toBe('refresh 10s')
  expect(left.map(part => part.text).join('').length).toBeLessThanOrEqual(40 - 'refresh 10s'.length - 2)
  expect(left.at(-1)?.text.endsWith('…')).toBe(true)
})
