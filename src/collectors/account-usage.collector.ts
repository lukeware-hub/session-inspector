import { ACCOUNT_USAGE_HEADERS, ACCOUNT_USAGE_URL, parseAccountUsage } from '../domain/account-usage'
import { conversationLines } from '../domain/code-lines'
import { changeUsage, type Engine } from '../state/repository'
import { recordContext } from './context.collector'
import { markAccountLimits, usesAccountLimits } from './limits-source'

// The rate-limit windows come from the account usage endpoint /usage reads, on the refresh cycle. Until it answers
// once (or off a subscription sign-in) they come from Claude Code's own figures (session.measure and session.usage).
let isReadingLiveUsage = false
let isReadingAccountUsage = false

// Reads the account's rate-limit windows as /usage shows them. Only a subscription sign-in (a bearer token) has
// them; an API key, a gateway or a refused request keeps the last windows.
export async function refreshAccountUsage($: Engine): Promise<void> {
  if (isReadingAccountUsage) return
  isReadingAccountUsage = true
  try {
    const authorization = await $.session.authorize()
    if (!authorization || authorization.kind !== 'bearer') return
    const response = await $.http.fetch(ACCOUNT_USAGE_URL, { headers: ACCOUNT_USAGE_HEADERS, auth: authorization.handle })
    const rateLimits = response.ok ? parseAccountUsage(response.text) : undefined
    if (!rateLimits) return
    markAccountLimits()
    await changeUsage($, current => ({ ...current, rateLimits }))
  } finally {
    isReadingAccountUsage = false
  }
}

// The session's cost, the account's rate-limit windows and the context fill as the engine holds them now. A
// measurement comes only with a model response, so other mods' model calls would otherwise wait for the next one.
export async function refreshLiveUsage($: Engine): Promise<void> {
  if (isReadingLiveUsage) return
  isReadingLiveUsage = true
  try {
    const { cost, rateLimits, context } = await $.session.usage()
    await recordContext($, context)
    // No windows reported keeps the last ones: a cleared session must not empty the account's limits. Once the
    // account endpoint answered, its windows stay.
    const limits = !usesAccountLimits() && rateLimits?.length ? rateLimits.map(limit => ({ kind: limit.kind, percentUsed: limit.percentUsed, resetsAt: limit.resetsAt })) : undefined
    if (!cost && !limits) return
    await changeUsage($, current => {
      const isSameCost = !cost || (current.costUsd === cost.usd && current.hasUnknownPrice === cost.hasUnknownPrice)
      const isSameLimits = !limits || JSON.stringify(current.rateLimits) === JSON.stringify(limits)
      if (isSameCost && isSameLimits) return current
      return {
        ...current,
        ...(cost ? { costUsd: cost.usd, hasUnknownPrice: cost.hasUnknownPrice } : {}),
        rateLimits: limits ?? current.rateLimits,
      }
    })
  } finally {
    isReadingLiveUsage = false
  }
}

// Counts the lines Edit and Write changed from the transcript: the main conversation and the
// subagents it started. Run when the inspector loads, so edits made before it (an install or
// reload mid-session) count too. A figure only grows: rows lost to a compaction never lower it.
export async function recountLines($: Engine): Promise<void> {
  const messages = await $.session.messages()
  const uses = messages.flatMap(message => message.toolUses)
  const agentIds = uses.flatMap(use => (use.agentId ? [use.agentId] : []))
  for (const agentId of agentIds) {
    const agent = await $.session.messages({ agentId })
    if (Array.isArray(agent)) uses.push(...agent.flatMap(message => message.toolUses))
  }
  const counted = conversationLines(uses)
  await changeUsage($, current => ({
    ...current,
    linesAdded: Math.max(current.linesAdded ?? 0, counted.added),
    linesRemoved: Math.max(current.linesRemoved ?? 0, counted.removed),
  }))
}
