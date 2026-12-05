# mod-session-inspector

English | [Português](README.pt-BR.md)

A Claude Code mod (a plugin of function hooks) that watches the current session and shows what is happening in it:
context, cost, tools, subagents, files, changed lines, CPU and memory.

It adds its own interface inside Claude: a framed **band right above the prompt** that is always visible, and an
**inspector pane** that opens with `/inspector`. It draws with Claude Code's own interface elements, in the terminal
and in the desktop app, with no web page and no server.

## Contents

- [How it works](#how-it-works)
- [Requirements](#requirements)
- [Install](#install)
- [Use it](#use-it)
- [What it shows](#what-it-shows)
- [Update and uninstall](#update-and-uninstall)
- [Renamed from session-inspector](#renamed-from-session-inspector)
- [Limits](#limits)
- [Privacy and safety](#privacy-and-safety)
- [Develop and test](#develop-and-test)
- [License](#license)

## How it works

1. **Observe.** The mod listens to the session's events (session start and end, turns, tool calls, subagents,
   measurements) and keeps names, counts, times and token figures in the session's memory.
2. **Refresh once a minute.** Every minute it reads every figure again (context, cost, rate limits, subagents,
   compaction point, Wi-Fi, CPU and memory, git) and the band draws that snapshot, so all its fields change together.
   The band's last line counts down to the next refresh (`refresh 60s` ... `refresh 1s`).
3. **Draw.** The band sits above the prompt. The pane opens on demand with `/inspector`.

Only real data from the session is shown. A value Claude Code has not reported yet is shown as `—`, never guessed.

## Requirements

- Claude Code 2.1.327 or newer (the version whose mod interface this release is built and tested against).

One install serves both the Claude Code terminal and the Claude desktop app: they share the same plugin folder.

## Install

**Option A: inside Claude Code** (type these in the chat box):

```
/plugin marketplace add lukeware-hub/mod-session-inspector
/plugin install mod-session-inspector@mod-session-inspector
```

**Option B: from a terminal** (on Windows: PowerShell or Git Bash):

```
claude plugin marketplace add lukeware-hub/mod-session-inspector
claude plugin install mod-session-inspector@mod-session-inspector
```

**Option C: ask Claude.** Say: "install the mod-session-inspector plugin from the lukeware-hub/mod-session-inspector
marketplace". Claude runs the commands of option B.

In the Claude desktop app you can also click **+** next to the prompt box, then **Plugins**, **Add marketplace**,
type `lukeware-hub/mod-session-inspector`, then **Add plugin**.

Then **start a new session** (restart Claude Code and the desktop app) so the mod is loaded. Check it with
`claude plugin list`: you should see `mod-session-inspector@mod-session-inspector`, status enabled. The band appears
above the prompt and `/inspector` opens the pane.

To try it without installing, from a local copy of this repository: `claude --plugin-dir .`

## Use it

| you do | what you see |
|--------|--------------|
| Look above the prompt | the framed band with the Context, Session, System and Limits rows |
| `/inspector` | the inspector pane, on the section shown last |
| `/inspector context` | the Context section: a progress bar of the window in use, its level, and the last readings |
| `/inspector tools` | the Tools section: each tool that ran in this session with its runs and errors |
| `/inspector <section>` | one section: `overview`, `context`, `sessions`, `activity`, `tools`, `agents`, `files` or `system` |
| `ctrl+x ctrl+a` | collapses or expands the band |

Where the pane is drawn is up to Claude Code: in the terminal's main screen it opens inline right above the prompt;
in the fullscreen layout it docks beside the transcript. In the pane you switch sections with the buttons or the keys
1 to 8.

The mod has no settings.

## What it shows

**The band.** A framed panel above the prompt. In the terminal it is one table whose cells share their lines:

```
╭────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╮
│ Session Inspector                                                            claude-opus-5-5   effort high   ● running │
│          ╭────────────────────────┬────────────────────────────┬─────────────────┬───────────────────────────────────╮ │
│ Context  │ used ████░░░░░░  45%   │ tokens 454k / 1M           │ level Normal    │ forecast ≈32 turns to compaction  │ │
│          ├────────────────────────┼────────────────────────────┼─────────────────┼───────────────────────────────────┤ │
│ Session  │ time 1h 14m            │ subagents 2 running of 5   │ cost $19.35     │ lines +37 −2                      │ │
│          ├────────────────────────┼────────────────────────────┼─────────────────┼───────────────────────────────────┤ │
│ System   │ CPU █░░░░░░░░░   5%    │ RAM 713 MB                 │ speed 99 tok/s  │ wifi ↓ 171 Kbps ↑ 75 Kbps         │ │
│          ├────────────────────────┼────────────────────────────┼─────────────────┼───────────────────────────────────┤ │
│ Limits   │ 5h ██░░░░░░░░  16%     │ 7d ░░░░░░░░░░   3%         │ turns 8         │ tools 82                          │ │
│          ╰────────────────────────┴────────────────────────────┴─────────────────┴───────────────────────────────────╯ │
│ account dev@example.com · claude.ai                                                                       refresh 7s │
╰────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────╯
```

In the Claude desktop app the same figures are bordered cards in four columns that line up in every row. Every
figure has a label, every percentage uses the same ten-cell scale, the header shows the effort of the last request,
and the Session row counts the subagents working right now. As the band narrows, the optional figures (forecast,
lines, speed, wifi) leave first, then whole columns from the right. A terminal without room for the table shows each
row on one line instead, and below five rows of room the frame is dropped.

**The pane.** Eight sections:

- **Overview**: status, model, context usage and window, tokens used, turns, tool calls, subagents, cost, lines
  changed, speed, CPU and memory, duration, last activity and event count.
- **Context**: tokens in context, window size, tokens available, level, where auto-compaction runs, growth per turn
  and turns left, compactions, what fills the window (system prompt, tools, memory, messages), what loads on every
  turn (memory files, MCP servers, skills, agents), the largest tool results, and the last 12 readings.
- **Session**: session id, status, start and end time, duration, turns, tool calls, model, token totals, cost and
  rate limits.
- **Activity**: the last 50 events (session start and end, turns, tool calls, failures, denials, subagents, alerts,
  compactions).
- **Tools**: every tool that actually ran, with runs, failures, permission denials, share of all calls, average
  time, the size of its results and last use; the slowest tools; MCP calls grouped by server.
- **Agents**: every subagent the session started, with type, status, task, turns, tool calls, duration, model and
  tools used.
- **Files**: lines added and removed since the session began, and the files tools read or edited.
- **System**: CPU and memory of the Claude Code process tree, model speed in tokens per second, and the computer's
  Wi-Fi download and upload.

**Other pieces:**

- **Account line.** The band's last line shows the email of the Claude Code account and how it signs in
  (`claude.ai`, `console`, ...), from Claude Code itself; `—` until it is known. It leaves when the band has no room.
- **Wi-Fi traffic.** The System row shows how many Kbps (kilobits per second, 1 Kbps = 1000 bits/s) the Wi-Fi
  receives and sends; it says `off` when no Wi-Fi adapter is up.
- **Agent list colors.** Each row of the agent list under the prompt gets a mark of its own color, filled while the
  agent works and hollow once it stops.
- **Context alerts.** A notification when context usage rises into High (85% or more) or Critical (95% or more).
  Levels: Normal 0-69%, Attention 70-84%, High 85-94%, Critical 95-100%.
- **Context forecast.** How many turns are left before auto-compaction (or a full window) at the pace of the last
  turns, in amber from three turns and in red on the last one.
- **Loop detector.** A notification, and a red line in the band, when the same call repeats four times within three
  minutes or three calls fail in a row.

## Update and uninstall

Update (then restart Claude Code and the desktop app):

```
claude plugin marketplace update mod-session-inspector
claude plugin update mod-session-inspector@mod-session-inspector
```

Uninstall:

```
claude plugin uninstall mod-session-inspector@mod-session-inspector
claude plugin marketplace remove mod-session-inspector
```

It is removed from both the terminal and the desktop app. See the
[release notes](https://github.com/lukeware-hub/mod-session-inspector/releases) for what each version changed.

## Renamed from session-inspector

Until 0.4.16 this plugin was `session-inspector`. If you installed it under that name, remove the old install,
then install again with the commands above:

```
claude plugin uninstall session-inspector@session-inspector
claude plugin marketplace remove session-inspector
```

The mod is the same; only the plugin name changed. The command is still `/inspector`.

## Limits

- CPU and Wi-Fi are rates between two readings, so they show from the second refresh on.
- The band refreshes once a minute; between two refreshes only the countdown moves.
- Built and tested against Claude Code 2.1.327 or newer.

## Privacy and safety

The mod only observes. It never changes a prompt, a response, a tool call or a permission, never blocks a tool and
never approves anything.

- It keeps only names, ids, counts, times, token figures, the paths of files tools read or edited and the account's
  email address Claude Code already holds, in the session's memory: never other tool arguments, file contents,
  prompts or model answers. Nothing is written to disk.
- It runs three kinds of read-only local command: `git rev-parse` and `git diff --numstat` (changed lines), the
  operating system's process list (`ps`, or PowerShell on Windows; CPU and memory), and the Wi-Fi adapter's byte
  counters.
- Its only network request reads the account's rate-limit usage, as `/usage` does, once a minute. It is made only
  with a subscription sign-in.

See [SECURITY.md](SECURITY.md).

## Develop and test

```
npm install
npm run check
```

`npm run check` runs `npm run typecheck` (`tsc -p .`), `npm run validate` (`claude plugin validate .`) and
`npm test` (`claude plugin test .`). The type check needs the declarations Claude Code writes into
`.claude-plugin/types/` each time it loads the mod, so start one session with `claude --plugin-dir .` first. Run
`claude --plugin-dir .` to try your copy: saving a file reloads the mod. Node.js 22 or newer is needed for
TypeScript.

More: [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/PRD.md](docs/PRD.md), [docs/ROADMAP.md](docs/ROADMAP.md) and [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
