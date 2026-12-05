import { atom, read, update } from 'claude-code'
import type { EngineInterface } from 'claude-code'

import {
  EMPTY_ACCOUNT,
  EMPTY_ACTIVITY,
  EMPTY_GIT,
  EMPTY_LOOP,
  EMPTY_PRESSURE,
  EMPTY_REFRESH,
  EMPTY_SESSION,
  EMPTY_SPEED,
  EMPTY_STATS,
  EMPTY_SYSTEM,
  EMPTY_USAGE,
  EMPTY_WIFI,
  type AccountRecord,
  type AgentRecord,
  type ContextReading,
  type FileRecord,
  type GitRecord,
  type LoopRecord,
  type PressureRecord,
  type RefreshRecord,
  type ResultRecord,
  type InspectorState,
  type InspectorTab,
  type SessionMetrics,
  type SessionRecord,
  type SpeedRecord,
  type SystemRecord,
  type ToolMetrics,
  type UsageRecord,
  type WifiRecord,
} from '../domain/models'
import { appendEvent, type EventInput } from '../domain/reducers'

export type Engine = EngineInterface
type Change<T> = (value: T) => T

// The only file that reads or writes $.state: the engine's scan reads atoms only where they are used.
// Change a shape tag when that value's fields change: values an older version stored are then read as the initial.
const sessionState = atom({ plugin: 'mod-session-inspector', key: 'session' } as const, EMPTY_SESSION, { shape: 'session-2' })
const contextState = atom({ plugin: 'mod-session-inspector', key: 'context' } as const, [], { shape: 'context-1' })
const activityState = atom({ plugin: 'mod-session-inspector', key: 'activity' } as const, EMPTY_ACTIVITY, { shape: 'activity-1' })
const statsState = atom({ plugin: 'mod-session-inspector', key: 'stats' } as const, EMPTY_STATS, { shape: 'stats-2' })
const toolsState = atom({ plugin: 'mod-session-inspector', key: 'tools' } as const, [], { shape: 'tools-3' })
const agentsState = atom({ plugin: 'mod-session-inspector', key: 'agents' } as const, [], { shape: 'agents-1' })
const usageState = atom({ plugin: 'mod-session-inspector', key: 'usage' } as const, EMPTY_USAGE, { shape: 'usage-1' })
const filesState = atom({ plugin: 'mod-session-inspector', key: 'files' } as const, [], { shape: 'files-1' })
const gitState = atom({ plugin: 'mod-session-inspector', key: 'git' } as const, EMPTY_GIT, { shape: 'git-1' })
const speedState = atom({ plugin: 'mod-session-inspector', key: 'speed' } as const, EMPTY_SPEED, { shape: 'speed-1' })
const systemState = atom({ plugin: 'mod-session-inspector', key: 'system' } as const, EMPTY_SYSTEM, { shape: 'system-1' })
const wifiState = atom({ plugin: 'mod-session-inspector', key: 'wifi' } as const, EMPTY_WIFI, { shape: 'wifi-1' })
const pressureState = atom({ plugin: 'mod-session-inspector', key: 'pressure' } as const, EMPTY_PRESSURE, { shape: 'pressure-1' })
const resultsState = atom({ plugin: 'mod-session-inspector', key: 'results' } as const, [], { shape: 'results-1' })
const loopState = atom({ plugin: 'mod-session-inspector', key: 'loop' } as const, EMPTY_LOOP, { shape: 'loop-1' })
const refreshState = atom({ plugin: 'mod-session-inspector', key: 'refresh' } as const, EMPTY_REFRESH, { shape: 'refresh-1' })
const accountState = atom({ plugin: 'mod-session-inspector', key: 'account' } as const, EMPTY_ACCOUNT, { shape: 'account-1' })
const tabState = atom({ plugin: 'mod-session-inspector', key: 'tab' } as const, 'overview' as InspectorTab)

export async function readState($: Engine): Promise<InspectorState> {
  const [session, contextReadings, activity, stats, tools, agents, usage, files, git, speed, system, wifi, pressure, results, loop, refresh, account, tab] = await Promise.all([
    read($, sessionState),
    read($, contextState),
    read($, activityState),
    read($, statsState),
    read($, toolsState),
    read($, agentsState),
    read($, usageState),
    read($, filesState),
    read($, gitState),
    read($, speedState),
    read($, systemState),
    read($, wifiState),
    read($, pressureState),
    read($, resultsState),
    read($, loopState),
    read($, refreshState),
    read($, accountState),
    read($, tabState),
  ])
  return { session, contextReadings, activity, stats, tools, agents, usage, files, git, speed, system, wifi, pressure, results, loop, refresh, account, tab }
}

export function readSession($: Engine): Promise<SessionRecord> {
  return read($, sessionState)
}

export function readContext($: Engine): Promise<ContextReading[]> {
  return read($, contextState)
}

export function changeSession($: Engine, change: Change<SessionRecord>): Promise<SessionRecord> {
  return update($, sessionState, change)
}

export function changeContext($: Engine, change: Change<ContextReading[]>): Promise<ContextReading[]> {
  return update($, contextState, change)
}

export function changeStats($: Engine, change: Change<SessionMetrics>): Promise<SessionMetrics> {
  return update($, statsState, change)
}

export function changeTools($: Engine, change: Change<ToolMetrics[]>): Promise<ToolMetrics[]> {
  return update($, toolsState, change)
}

export function changeAgents($: Engine, change: Change<AgentRecord[]>): Promise<AgentRecord[]> {
  return update($, agentsState, change)
}

export function changeUsage($: Engine, change: Change<UsageRecord>): Promise<UsageRecord> {
  return update($, usageState, change)
}

export function changeFiles($: Engine, change: Change<FileRecord[]>): Promise<FileRecord[]> {
  return update($, filesState, change)
}

export function readGit($: Engine): Promise<GitRecord> {
  return read($, gitState)
}

export function changeGit($: Engine, change: Change<GitRecord>): Promise<GitRecord> {
  return update($, gitState, change)
}

export function changeSpeed($: Engine, change: Change<SpeedRecord>): Promise<SpeedRecord> {
  return update($, speedState, change)
}

export function readSystem($: Engine): Promise<SystemRecord> {
  return read($, systemState)
}

export function changeSystem($: Engine, change: Change<SystemRecord>): Promise<SystemRecord> {
  return update($, systemState, change)
}

// The Wi-Fi reading belongs to the computer, so a new session keeps it.
export function changeWifi($: Engine, change: Change<WifiRecord>): Promise<WifiRecord> {
  return update($, wifiState, change)
}

export function changePressure($: Engine, change: Change<PressureRecord>): Promise<PressureRecord> {
  return update($, pressureState, change)
}

export function changeResults($: Engine, change: Change<ResultRecord[]>): Promise<ResultRecord[]> {
  return update($, resultsState, change)
}

export function changeLoop($: Engine, change: Change<LoopRecord>): Promise<LoopRecord> {
  return update($, loopState, change)
}

// The refresh cycle and the account belong to the process, so a new session keeps them.
export function changeRefresh($: Engine, change: Change<RefreshRecord>): Promise<RefreshRecord> {
  return update($, refreshState, change)
}

export function readAccount($: Engine): Promise<AccountRecord> {
  return read($, accountState)
}

export function changeAccount($: Engine, change: Change<AccountRecord>): Promise<AccountRecord> {
  return update($, accountState, change)
}

export function setTab($: Engine, tab: InspectorTab): Promise<InspectorTab> {
  return update($, tabState, () => tab)
}

export async function logEvent($: Engine, input: EventInput): Promise<void> {
  await update($, activityState, log => appendEvent(log, input))
}

// Starts every session value over, for a new session id; the open section stays.
export async function resetState($: Engine): Promise<void> {
  await Promise.all([
    update($, sessionState, () => EMPTY_SESSION),
    update($, contextState, () => []),
    update($, activityState, () => EMPTY_ACTIVITY),
    update($, statsState, () => EMPTY_STATS),
    update($, toolsState, () => []),
    update($, agentsState, () => []),
    // The account's rate-limit windows belong to the account, so a new session keeps them.
    update($, usageState, current => ({ ...EMPTY_USAGE, rateLimits: current.rateLimits })),
    update($, filesState, () => []),
    update($, gitState, () => EMPTY_GIT),
    update($, speedState, () => EMPTY_SPEED),
    update($, systemState, () => EMPTY_SYSTEM),
    update($, pressureState, () => EMPTY_PRESSURE),
    update($, resultsState, () => []),
    update($, loopState, () => EMPTY_LOOP),
  ])
}

export async function touchSession($: Engine, at: number): Promise<void> {
  await update($, sessionState, session => ({ ...session, lastActivity: at }))
}
