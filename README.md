# People on the Prompt

Tools for creating with AI while keeping the creative reins.

**Early test version.** Expect rough edges.

## Imprint

A private mirror of how you work with AI, built from your own Claude Code sessions:

- **Where you lose time:** corrections you keep making, each with a rule for your AI
- **Where the reins slip:** creative roles the AI ended up holding
- **How you work:** your recurring workflows as cards, step by step. A hand marks every step a person holds (the hand shows what you do there: brief, pick, send back, test, decide). A handshake marks steps you do together with AI. AI steps have no hand. Plus what a human holds and the usual trap.
- **Choose what to share:** a shareable, principle level version of each workflow. Nothing is sent anywhere. If you want, one click on "Send to People on the Prompt" opens https://people-on-the-prompt.vercel.app with your chosen cards already loaded. Nothing is sent until you check the preview and press Send there. Every workflow is reviewed before it goes up.

### Install

In Claude Code:

```
/plugin marketplace add fuckupic/imprint
/plugin install imprint@people-on-the-prompt
/imprint
```

`/imprint 30` looks at the last 30 days. `/plugin update` gets new versions.

### Where your data goes

Your sessions stay on your computer. The analysis runs through your own Claude account, so excerpts go to Anthropic exactly as in normal Claude Code use. Nothing is sent to People on the Prompt. Results are saved only in `~/.imprint/`. Delete it any time.

Czech guide for testers: [Imprint-navod-pro-testery.pdf](Imprint-navod-pro-testery.pdf)
