import type { Register } from 'claude-code'

import { readIdentity, registerAccountCollector } from '../src/collectors/account.collector'
import { recountLines } from '../src/collectors/account-usage.collector'
import { registerAgentsCollector } from '../src/collectors/agents.collector'
import { recordContext, registerContextCollector } from '../src/collectors/context.collector'
import { inBackground } from '../src/collectors/host.collector'
import { startRefreshCycle } from '../src/collectors/refresh.collector'
import { registerSessionCollector, syncSession } from '../src/collectors/session.collector'
import { registerSpeedCollector } from '../src/collectors/speed.collector'
import { registerToolsCollector } from '../src/collectors/tools.collector'
import { registerInspectorCommand, registerInspectorCommandHandler } from '../src/commands/inspector.command'
import { registerAbovePrompt } from '../src/ui/above-prompt'
import { registerAgentRow } from '../src/ui/agent-row'
import { registerInspectorPane } from '../src/ui/inspector-pane'

// Session Inspector observes the session: every hook passes the event on unchanged.
export const register: Register = on => {
  // Runs again on each hot reload; the values of the same session are kept.
  on('session.start', async ($, e, next) => {
    await registerInspectorCommand($)
    await syncSession($)
    await recordContext($, (await $.session.usage()).context)
    // Cost, rate limits, Wi-Fi, CPU and memory, and git, read together every minute.
    startRefreshCycle($)
    inBackground(readIdentity($))
    inBackground(recountLines($))
    return next(e)
  }).catch(($, e, next) => next(e))

  registerSessionCollector(on)
  registerContextCollector(on)
  registerToolsCollector(on)
  registerAgentsCollector(on)
  registerSpeedCollector(on)
  registerAccountCollector(on)
  registerInspectorCommandHandler(on)
  registerAbovePrompt(on)
  registerAgentRow(on)
  registerInspectorPane(on)
}
