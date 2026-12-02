import type { Timer } from 'claude-code'

import type { InspectorState } from '../domain/models'
import { changeRefresh, readState, type Engine } from '../state/repository'
import { refreshLiveUsage } from './account-usage.collector'
import { syncAgents } from './agents.collector'
import { inBackground, refreshGit, sampleSystem, sampleWifi } from './host.collector'
import { refreshPressure } from './insights.collector'

// Every figure of the band is read again on one cycle, and the band draws the snapshot taken at its end: all fields
// change together at each refresh, and between two refreshes only the countdown moves.
export const REFRESH_EVERY_MS = 10_000
// The countdown is drawn again once a second.
const TICK_EVERY_MS = 1_000

let refreshTimer: Timer | undefined
let tickTimer: Timer | undefined

export type BandSnapshot = { state: InspectorState; at: number }

let snapshot: BandSnapshot | undefined

// What the band shows: the state as the last refresh read it, and when; undefined before the first one ends.
export function bandSnapshot(): BandSnapshot | undefined {
  return snapshot
}

// Reads every figure now (cost, rate limits, context, subagents, compaction point, Wi-Fi, CPU and memory, git), sets
// when the next cycle runs, then takes the snapshot the band draws until the next refresh.
export async function refreshNow($: Engine): Promise<void> {
  const at = await $.clock.now()
  await changeRefresh($, () => ({ nextAt: at + REFRESH_EVERY_MS }))
  const reads = [refreshLiveUsage($), syncAgents($), refreshPressure($, false), sampleWifi($), sampleSystem($, true), refreshGit($)]
  await Promise.all(reads.map(work => work.catch(() => undefined)))
  snapshot = { state: await readState($), at }
  $.ui.invalidate('ui.render')
}

// Refreshes now and every ten seconds, and redraws the countdown each second; a new session start replaces the timers.
export function startRefreshCycle($: Engine): void {
  refreshTimer?.cancel()
  tickTimer?.cancel()
  snapshot = undefined
  inBackground(refreshNow($))
  refreshTimer = $.clock.every(REFRESH_EVERY_MS, () => inBackground(refreshNow($)))
  tickTimer = $.clock.every(TICK_EVERY_MS, () => $.ui.invalidate('ui.render'))
}

// Whole seconds until the next refresh, from 10 down to 1; undefined before the first cycle.
export function secondsToRefresh(nextAt: number | undefined, now: number): number | undefined {
  if (nextAt === undefined) return undefined
  const seconds = Math.ceil((nextAt - now) / 1_000)
  return Math.min(REFRESH_EVERY_MS / 1_000, Math.max(1, seconds))
}
