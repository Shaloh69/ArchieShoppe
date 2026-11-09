# Decision: never identify a process to stop on the shared server by name or command-line content

**Date:** 2026-09-24
**Raised by:** whoever works on EngiRent, via a message during this session — *"Whoever works
on UniThrift or EcoCharge on that PC needs to stop killing node.exe or dist\index.js by name,
because it takes EngiRent down too. They should kill by PID only. I can't prevent it from this
repo."*
**Status:** in effect. Binding on anyone acting in this repo against `desktop-gklhcri`.

## What happened

While recovering from a self-inflicted `npm ci`-while-running incident (see `infra/server/
build.ps1`'s own comment on it), an interactive recovery command searched **every process on
the shared box** for anything whose command line contained the substring `dist.index.js`, then
stopped whatever matched:

```powershell
Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match "dist.index.js" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

`desktop-gklhcri` runs three separate thesis projects (UniThrift, EngiRent, EcoCharge), and a
compiled TypeScript Node backend invoked as `node dist\index.js` is an extremely common
convention — there is no reason EngiRent's own API isn't invoked exactly that way. This command
could not, and did not try to, distinguish "a UniThrift process" from "any process anywhere on
this machine whose command line happens to contain that text". Checked afterward: EngiRent's
port-5000 process showed a start time a few minutes after this command ran — suspicious, not
proven (no access to EngiRent's own logs), and not dismissed either.

This was an ad-hoc interactive command, not anything in a committed script. That distinction
doesn't make it safe to do again — it only means the fix has to be a rule about how I act, not
a diff to review.

## The rule, from now on

**A process on `desktop-gklhcri` may only be identified for stopping by one of these, never by
process name or command-line content:**

1. **A Scheduled Task's own name**, via `Stop-ScheduledTask -TaskName <exact-registered-name>`.
   This is what every committed script in `infra/server/` and `infra/kiosk/` already does, and
   is safe: Task Scheduler stops the exact task and its process tree, nothing else.
2. **The port a process owns**, via `(Get-NetTCPConnection -LocalPort <port> -State Listen).
   OwningProcess`, when the port is one this project actually allocated (UniThrift: 31000-31014, of which 31010-31014 are the dev stack since 2026-11-09;
   see `phases/PHASE-6-infrastructure-selfhost.md` §6.1b). Two processes cannot bind the same
   port, so this can never collide with EngiRent's or EcoCharge's ports.
3. **A PID obtained from a command I just ran myself** (e.g., the PID printed by `Start-Process`
   or a task I just started), used immediately, never re-derived later by searching the system
   for "whatever looks like it now".

**Never**: `taskkill /IM`, `Stop-Process -Name`, or any `Get-Process`/`Get-CimInstance` filter
on `CommandLine`, `ProcessName`, or similar free-text matching across ALL processes on this
machine. If recovering from a stuck process and neither (1) nor (2) applies, stop and ask
rather than searching broadly — a wrong guess here takes down a project that isn't even mine,
with no way for its owner to defend against it from their own repo.

## What EngiRent's side offered

Their own message: *"If it keeps happening during your test, I can add a small watchdog that
restarts EngiRent's API automatically, like EcoCharge's."* That is their call to make in their
own project, not something to build from here. If it happens again despite this rule, say so
plainly (time + what was run) so they can decide.
