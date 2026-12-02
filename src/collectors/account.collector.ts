import type { On } from 'claude-code'

import { changeAccount, readAccount, type Engine } from '../state/repository'

const EMAIL = /[^\s@<>()"',;:]+@[^\s@<>()"',;:]+\.[^\s@<>()"',;:.]+/

// The first email address in a text; nothing else of the text is kept.
export function findEmail(text: string): string | undefined {
  return text.match(EMAIL)?.[0]
}

// How the session is signed in and, where the engine answers this mod, the account's email. Read again at each
// refresh, so a switch to another account shows within a minute. An address the engine does not give is kept only
// while the sign-in kind stays the same: a new kind means another account, and its old address would be wrong. The
// built-in privacy mods refuse a mod installed for the user, so the email usually comes from the context instead.
export async function readIdentity($: Engine): Promise<void> {
  const identity = await $.session.identity()
  if (identity.deny !== undefined) return
  const email = identity.email ?? identity.contextEmail
  await changeAccount($, current => ({
    ...current,
    kind: identity.kind,
    email: email ?? (current.kind === identity.kind ? current.email : undefined),
  }))
}

// Reads the account's email from the `userEmail` block Claude Code puts in the conversation's context, at each prompt,
// so a switch to another account replaces the address read before. The blocks pass on unchanged: the inspector only
// observes.
export function registerAccountCollector(on: On): void {
  on('prompt.context', async ($, e, next) => {
    const block = e.blocks.find(candidate => candidate.name === 'userEmail')
    const email = block && findEmail(block.text)
    if (email && (await readAccount($)).email !== email) await changeAccount($, current => ({ ...current, email }))
    return next(e)
  }).catch(($, e, next) => next(e))
}
