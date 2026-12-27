"""Workflows and share picker for Imprint. Pages are built from the analyzed cards; nothing is sent anywhere."""
import html
import json
from pathlib import Path

VERBS_AI = "searches, drafts options, builds, fixes, checks, operates, plans, runs agents, explains, pushes back, remembers"
VERBS_YOU = "briefs, adds context, invents, picks, sends back, tests in reality, questions, decides, unlocks, lets it run, sends"

WF_PROMPT = """Below are work blocks of one creator working with an AI assistant: title, project, phases (what the AI did, what the human did) and the human's corrections.
Find the RECURRING workflows (1 to 8, fewer if there is little data). Not how it went, but how it should go next time: clean, no dead ends, learned from the corrections.
For each step say who holds it: "you" (the human, ideally without AI), "together" (repeated exchange), "ai" (AI alone).
Give each step one human verb and one AI verb from these lists ("none" is allowed):
AI: """ + VERBS_AI + """
Human: """ + VERBS_YOU + """
"sends back" = rejects or fixes AI output. "unlocks" = gives access or clicks where the AI cannot. "lets it run" = does not intervene.
Return ONLY JSON:
{"workflows":[{"name":"short name","when":"when to use it, 1 sentence","steps":[{"name":"...","who":"you|together|ai","you":"verb","ai":"verb","desc":"1 or 2 concrete sentences","together":{"you_give":"...","ai_returns":"...","rounds":"...","done_when":"..."}}],"without_ai":[{"what":"what to do without AI","why":"why, from the data"}],"trap":"the most common mistake in this workflow, from the data","example":"a real example from the data, 1 sentence, no names","blocks":[indices of the blocks that use this workflow]}]}
"together" only for together steps. 4 to 7 steps per workflow. Plain English, no em dashes.

BLOCKS:
"""

SHARE_PROMPT = """Below are a creator's private workflows. Make a SHAREABLE version of each, at the level of principle, so other creators can learn from it.
Rules:
- no objects, roles or places from the author's world (no game, players, stream, narrator, clients, payouts, tool accounts), use general words (output, the people it affects, audience, money)
- keep step names short and general, keep who holds each step and the verbs
- "without_ai": 3 items, max 8 words each, as actions
- "trap": one sentence, max 22 words
- "example": max 25 words, from practice but so general you cannot tell the field or brand
- "name" and "when" must not reveal the project (a field like "video" or "app" may stay)
- test every line: would a designer, a teacher and a programmer understand it, and is it impossible to tell whose work it is? If not, rewrite.
Return ONLY JSON: {"shared":[{"name":"...","when":"...","steps":[{"name":"...","who":"you|together|ai","you":"verb","ai":"verb"}],"without_ai":[{"what":"..."}],"trap":"...","example":"..."}]}
Same order as the input. Plain English, no em dashes.

WORKFLOWS:
"""


def _block_text(i, c):
    ph = "\n".join("- %s | AI: %s | HUMAN: %s" % (p.get("name", ""), p.get("ai", ""), p.get("human", "")) for p in c.get("phases", []))
    mo = "\n".join("* %s/%s: %s (%s)" % (m.get("type"), m.get("why"), m.get("what"), m.get("reason", "")) for m in c.get("moments", []))
    return "## [%d] %s (project: %s)\n%s\n%s" % (i, c.get("title", ""), c.get("project", ""), ph, mo)


def build_workflows(cards, ask):
    """Two calls to the user's own Claude: private workflows, then their shareable versions."""
    usable = [(i, c) for i, c in enumerate(cards) if c.get("phases")]
    if not usable:
        return {"workflows": [], "shared": []}
    body = "\n\n".join(_block_text(i, c) for i, c in usable)[:140000]
    try:
        wf = ask(WF_PROMPT + body).get("workflows", [])
    except Exception as e:
        print("  workflows skipped: %s" % str(e)[:80])
        return {"workflows": [], "shared": []}
    slim = [{"name": w.get("name"), "when": w.get("when"), "steps": [{k: s.get(k) for k in ("name", "who", "you", "ai")} for s in w.get("steps", [])],
             "without_ai": w.get("without_ai"), "trap": w.get("trap"), "example": w.get("example")} for w in wf]
    try:
        shared = ask(SHARE_PROMPT + json.dumps(slim, ensure_ascii=False)).get("shared", [])
    except Exception as e:
        print("  share versions skipped: %s" % str(e)[:80])
        shared = []
    return {"workflows": wf, "shared": shared[: len(wf)]}


def _blob(obj):
    return json.dumps(obj, ensure_ascii=False).replace("<", "\x3c")


def _page(title, body_html, data, css_name, js_name):
    assets = Path(__file__).resolve().parent / "assets"
    css = (assets / css_name).read_text(encoding="utf-8")
    js = (assets / js_name).read_text(encoding="utf-8")
    return ('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            '<title>%s · Imprint</title><link href="https://fonts.googleapis.com/css2?family=Bungee&family=Inter:wght@400;600;800&display=swap" rel="stylesheet">'
            "<style>%s</style>%s<script>const DATA=%s;</script><script>%s</script></html>") % (html.escape(title), css, body_html, _blob(data), js)


def _blocks_page(cards):
    secs = []
    for i, c in enumerate(cards):
        ph = "".join("<li><b>%s</b><br>AI: %s<br>You: %s</li>" % (html.escape(p.get("name", "")), html.escape(p.get("ai", "")), html.escape(p.get("human", ""))) for p in c.get("phases", []))
        mo = "".join("<li>%s: %s</li>" % (html.escape(str(m.get("type"))), html.escape(str(m.get("what")))) for m in c.get("moments", []))
        secs.append('<section id="c%d"><h2>%s</h2><p class="meta">%s · %s</p><ol>%s</ol><ul>%s</ul></section>' % (
            i, html.escape(c.get("title", "")), html.escape(c.get("project") or ""), html.escape((c.get("start") or "")[:10]), ph, mo))
    return ('<!doctype html><html lang="en"><meta charset="utf-8"><title>Your work blocks · Imprint</title><style>body{font:15px/1.5 Inter,sans-serif;background:#FFF9EE;color:#2B2B2B;max-width:820px;margin:0 auto;padding:32px}'
            "section{background:#fff;border:2px solid #2B2B2B;border-radius:12px;padding:16px 20px;margin-bottom:16px}section:target{border-color:#E05A43}h2{margin:0;font-size:19px}.meta{color:#777;margin:2px 0 8px}li{margin-bottom:6px}</style>"
            '<p><a href="workflows.html">Back</a></p>' + "".join(secs) + "</html>")


def write_pages(out, cards, wf):
    (out / "workflows.json").write_text(json.dumps(wf, ensure_ascii=False, indent=1), encoding="utf-8")
    blocks = [{"i": i, "title": c.get("title", ""), "project": c.get("project") or "Other", "date": (c.get("start") or "")[:10]} for i, c in enumerate(cards)]
    (out / "workflows.html").write_text(_page("How you work",
        '<aside><div class="brand"><div><b>How you work</b><small>From your own sessions</small></div></div><div class="tabs"><button id="t-wf">Workflows</button><button id="t-p">Projects</button></div><div id="nav"></div><a class="back" href="imprint.html">Back to your Imprint</a> <a class="back" href="share.html">Choose what to share</a> <a class="back" href="https://people-on-the-prompt.vercel.app" target="_blank" rel="noopener">See how others work</a></aside><main><div class="in" id="det"></div></main>',
        {"workflows": wf["workflows"], "blocks": blocks}, "workflows.css", "workflows.js"), encoding="utf-8")
    (out / "share.html").write_text(_page("Choose what to share",
        '<header><div class="w"><h1>What would you share?</h1><div id="tabs"></div><a class="hb" href="workflows.html">Back</a></div></header><div class="w main"><div id="lv"></div><div id="pv"></div></div><div class="out"><div class="w"><p id="note">Nothing leaves your computer until you press Send on the next page.</p><button id="cp" class="ghost">Copy text</button><button id="dl" class="ghost">Save file</button><a id="go" class="go" href="https://people-on-the-prompt.vercel.app/share.html" target="_blank" rel="noopener">Send to People on the Prompt</a></div></div>',
        {"names": [w.get("name") for w in wf["workflows"]], "shared": wf["shared"]}, "share.css", "share.js"), encoding="utf-8")
    (out / "blocks.html").write_text(_blocks_page(cards), encoding="utf-8")
