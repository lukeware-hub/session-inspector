import type { On } from 'claude-code'

import { changeAccount, readAccount, type Engine } from '../state/repository'

const EMAIL = /[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:.]+/

// The first email address in a text; nothing else of the text is kept.
export function findEmail(text: string): string | undefined {
  return text.match(EMAIL)?.[0]
}

// How the session is signed in and, where the engine answers this mod, the account's email. The built-in privacy mods
// refuse a mod installed for the user, so the email usually comes from the conversation's context instead.
export async function readIdentity($: Engine): Promise<void> {
  const identity = await $.session.identity()
  if (identity.deny !== undefined) return
  const email = identity.email ?? identity.contextEmail
  await changeAccount($, current => ({ ...current, kind: identity.kind, email: email ?? current.email }))
}

// Reads the account's email from the `userEmail` block Claude Code puts in the conversation's context. The blocks
// pass on unchanged: the inspector only observes.
export function registerAccountCollector(on: On): void {
  on('prompt.context', async ($, e, next) => {
    const block = e.blocks.find(candidate => candidate.name === 'userEmail')
    const email = block && findEmail(block.text)
    if (email && !(await readAccount($)).email) await changeAccount($, current => ({ ...current, email }))
    return next(e)
  }).catch(($, e, next) => next(e))
}
