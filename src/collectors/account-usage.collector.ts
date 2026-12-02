import { conversationLines } from '../domain/code-lines'
import { changeUsage, type Engine } from '../state/repository'
import { recordContext } from './context.collector'

// The rate-limit windows come only from Claude Code's own figures (session.measure and session.usage); the
// inspector makes no network request for them. Read on the refresh cycle.
let isReadingLiveUsage = false

// The session's cost, the account's rate-limit windows and the context fill as the engine holds them now. A
// measurement comes only with a model response, so other mods' model calls would otherwise wait for the next one.
export async function refreshLiveUsage($: Engine): Promise<void> {
  if (isReadingLiveUsage) return
  isReadingLiveUsage = true
  try {
    const { cost, rateLimits, context } = await $.session.usage()
    await recordContext($, context)
    // No windows reported keeps the last ones: a cleared session must not empty the account's limits.
    const limits = rateLimits?.length ? rateLimits.map(limit => ({ kind: limit.kind, percentUsed: limit.percentUsed, resetsAt: limit.resetsAt })) : undefined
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
