---
description: Build your private creative mirror (Imprint) from your recent Claude Code sessions
argument-hint: "[days, default 14]"
---

Run the Imprint mirror for the user. It reads their local Claude Code sessions, analyzes them with their own Claude (claude -p, their own account), and writes a private HTML report. Nothing is sent to People on the Prompt.

1. Tell the user in one line: this reads their last N days of sessions, analyzes them through their own Claude account (excerpts go to Anthropic as in normal Claude Code use, nothing to People on the Prompt) and takes a few minutes.
2. Run: `python3 "${CLAUDE_PLUGIN_ROOT}/imprint/imprint.py" --days ${ARGUMENTS:-14}`
   Run it with a long timeout (up to 30 minutes) and wait for it.
3. When it finishes it prints the report path and opens it. Summarize in 3 short lines: the top "lose time" item, the top "reins slip" item, and "try this week". Then mention ~/.imprint/workflows.html (their workflows step by step: who holds each step, You / Together / AI) and that share.html lets them choose what, if anything, to share: one click on "Send to People on the Prompt" opens the gallery with the chosen cards loaded, and nothing is sent until they press Send there.
4. Tell them their suggested AI rules are in ~/.imprint/rules.md. Do NOT copy them into any config unless the user asks.
