# Imprint · People on the Prompt

Your private creative mirror, built from your own Claude Code sessions.

It shows where you lose time correcting AI, where the creative reins slip (roles the AI ended up holding), blind spots, a weekly trend and one thing to try this week. It also maps how you work: your recurring workflows step by step, who holds each step (You / Together / AI), what to do without AI and the usual trap, linked to your projects. And it suggests rules for your AI.

If you want, `share.html` makes a shareable version of each workflow at the level of principle. You pick a level per workflow (nothing / skeleton / skeleton and lessons / everything) and strike out anything. One click on **Send to People on the Prompt** opens the gallery with your chosen cards loaded. Nothing is sent until you check the preview and press Send there.

**Where your data goes.** Your sessions stay on your computer. The analysis runs through your own Claude account, so excerpts are sent to Anthropic exactly as in normal Claude Code use. Nothing is sent to People on the Prompt. The report and rules are saved only in `~/.imprint/`.

## Install
In Claude Code:
```
/plugin marketplace add <path-or-repo-of-this-folder's-parent>
/plugin install imprint@people-on-the-prompt
```
Then run `/imprint` (or `/imprint 30` for the last 30 days).

Or without the plugin: `python3 imprint/imprint.py --days 14`

Output goes to `~/.imprint/` (report, rules, cards). Delete the folder any time.
