import { describe, expect, test } from 'claude-code/testing'

import { bar, fit, formatDuration, formatPercent, formatRemaining, formatReset, formatResetAt, formatTokens, sparkline } from '../src/domain/formatters'
import { contextLevel, contextPercent, isAlertRise } from '../src/domain/thresholds'
import { parseTab } from '../src/commands/inspector.command'
import { loadColor } from '../src/ui/components'

describe('context thresholds', () => {
  test('levels follow the bands 0-69, 70-84, 85-94, 95-100', () => {
    expect(contextLevel(0)).toBe('normal')
    expect(contextLevel(69)).toBe('normal')
    expect(contextLevel(70)).toBe('attention')
    expect(contextLevel(84)).toBe('attention')
    expect(contextLevel(85)).toBe('high')
    expect(contextLevel(94)).toBe('high')
    expect(contextLevel(95)).toBe('critical')
    expect(contextLevel(100)).toBe('critical')
  })

  test('percent is computed only from valid figures', () => {
    expect(contextPercent(50_000, 200_000)).toBe(25)
    expect(contextPercent(300_000, 200_000)).toBe(100)
    expect(contextPercent(undefined, 200_000)).toBeUndefined()
    expect(contextPercent(10, 0)).toBeUndefined()
    expect(contextPercent(-1, 100)).toBeUndefined()
    expect(contextPercent(Number.NaN, 100)).toBeUndefined()
  })

  test('an alert fires only when the level rises into High or Critical', () => {
    expect(isAlertRise(undefined, 'high')).toBe(true)
    expect(isAlertRise('attention', 'high')).toBe(true)
    expect(isAlertRise('high', 'critical')).toBe(true)
    expect(isAlertRise('high', 'high')).toBe(false)
    expect(isAlertRise('critical', 'high')).toBe(false)
    expect(isAlertRise('normal', 'attention')).toBe(false)
  })
})

describe('load colors', () => {
  test('CPU and limit bars are colored at every level, on the context scale', () => {
    expect([0, 16, 69, 70, 84, 85, 94, 95, 100].map(loadColor)).toEqual([
      'success', 'success', 'success', 'warning', 'warning', 'warning', 'warning', 'error', 'error',
    ])
  })
})

describe('formatting', () => {
  test('tokens', () => {
    expect(formatTokens(950)).toBe('950')
    expect(formatTokens(1234)).toBe('1.2k')
    expect(formatTokens(200_000)).toBe('200k')
    expect(formatTokens(1_500_000)).toBe('1.5M')
    expect(formatTokens(undefined)).toBe('—')
    expect(formatTokens(-5)).toBe('—')
  })

  test('durations', () => {
    expect(formatDuration(450)).toBe('450ms')
    expect(formatDuration(45_000)).toBe('45s')
    expect(formatDuration(125_000)).toBe('2m 05s')
    expect(formatDuration(3_720_000)).toBe('1h 02m')
    expect(formatDuration(undefined)).toBe('—')
    expect(formatDuration(Number.NaN)).toBe('—')
  })

  test('percent, bars, sparklines and fitting', () => {
    expect(formatPercent(42)).toBe('42%')
    expect(formatPercent(undefined)).toBe('—')
    expect(bar(50, 4)).toBe('██░░')
    expect(bar(150, 2)).toBe('██')
    expect(sparkline([0, 50, 100])).toBe('▁▅█')
    expect(fit('abcdef', 4)).toBe('abc…')
    expect(fit('abc', 4)).toBe('abc')
  })
})

describe('rate-limit renewal', () => {
  const now = new Date(2026, 11, 2, 12, 20).getTime()
  const at = (day: number, hours: number, minutes: number) => new Date(2026, 11, day, hours, minutes).toISOString()

  test('time left keeps two units at most and rounds up to the minute', () => {
    expect(formatRemaining(45 * 60_000)).toBe('45m')
    expect(formatRemaining(30_000)).toBe('1m')
    expect(formatRemaining(130 * 60_000)).toBe('2h 10m')
    expect(formatRemaining((3 * 24 + 4) * 3_600_000)).toBe('3d 4h')
    expect(formatRemaining(-5_000)).toBe('0m')
  })

  test('the renewal names today and tomorrow, and a later day by weekday and date', () => {
    expect(formatResetAt(at(2, 14, 30), now)).toBe('today 14:30')
    expect(formatResetAt(at(3, 9, 0), now)).toBe('tomorrow 09:00')
    expect(formatResetAt(at(10, 9, 0), now)).toBe('Thu 10 Dec 09:00')
    expect(formatResetAt(undefined, now)).toBeUndefined()
    expect(formatResetAt('not a date', now)).toBeUndefined()
  })

  test('the full text joins the renewal and the time left', () => {
    expect(formatReset(at(2, 14, 30), now)).toBe('today 14:30 (in 2h 10m)')
    expect(formatReset(undefined, now)).toBeUndefined()
  })
})

describe('command arguments', () => {
  test('a section name opens that section', () => {
    expect(parseTab(' Tools ')).toBe('tools')
    expect(parseTab('')).toBeUndefined()
    expect(parseTab('nope')).toBeUndefined()
  })
})
