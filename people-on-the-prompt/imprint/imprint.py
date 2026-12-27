#!/usr/bin/env python3
"""Imprint by People on the Prompt.
Reads your local Claude Code sessions, asks your own Claude to find where you corrected it,
and builds a private mirror: where you lose time, where the creative reins slip, blind spots,
a weekly trend and one thing to try. Nothing is sent to People on the Prompt. The analysis runs through
your own Claude account, so excerpts of your sessions go to Anthropic, just like normal Claude Code work."""
import sys as _s
from pathlib import Path as _P
_s.path.insert(0, str(_P(__file__).resolve().parent))
from pages import build_workflows, write_pages
import argparse, collections, html, json, re, shutil, subprocess, sys, time, webbrowser
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path

HOME = Path.home()
OUT = HOME / ".imprint"
CARDS = OUT / "cards"
ASSETS_SRC = Path(__file__).resolve().parent / "assets"
CLAUDE = shutil.which("claude") or str(HOME / ".local/bin/claude")


def user_text(r):
    m = r.get("message", {})
    if r.get("type") != "user" or m.get("role") != "user":
        return None
    c = m.get("content")
    if isinstance(c, str):
        t = c
    elif isinstance(c, list):
        if any(isinstance(x, dict) and x.get("type") == "tool_result" for x in c):
            return None
        t = " ".join(x.get("text", "") for x in c if isinstance(x, dict) and x.get("type") == "text")
    else:
        return None
    t = re.sub(r"<system-reminder>.*?</system-reminder>", "", t, flags=re.S)
    t = re.sub(r"<pasted_content[^>]*>.*?</pasted_content[^>]*>", "[pasted text]", t, flags=re.S).strip()
    if not t or t.startswith("<") or t.startswith("This session is being continued"):
        return None
    return t


def parse_ts(ts):
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        return None


def interactive(path):
    """Skip sessions started headless (claude -p), including Imprint's own analysis calls."""
    with open(path, encoding="utf-8", errors="ignore") as f:
        for i, line in enumerate(f):
            if i > 60:
                break
            try:
                r = json.loads(line)
            except ValueError:
                continue
            if r.get("type") in ("user", "assistant") and r.get("entrypoint"):
                return r.get("entrypoint") != "sdk-cli"
    return True


def blocks(path, since, min_msgs=5, gap_s=2400):
    """Split one session into work blocks at pauses longer than 40 minutes."""
    out, cur, last = [], None, None
    for line in open(path, encoding="utf-8", errors="ignore"):
        try:
            r = json.loads(line)
        except ValueError:
            continue
        ts = parse_ts(r.get("timestamp", ""))
        if ts and ts < since:
            continue
        t = user_text(r)
        if t is None:
            if cur is not None and r.get("type") == "assistant":
                for x in r.get("message", {}).get("content", []) or []:
                    if isinstance(x, dict) and x.get("type") == "tool_use":
                        cur["steps"][-1]["ai"] += 1
                        if len(cur["steps"][-1]["did"]) < 2:
                            inp = x.get("input", {}) or {}
                            d = inp.get("description") or str(inp.get("command") or inp.get("code") or x.get("name", "")).strip().splitlines()[:1]
                            cur["steps"][-1]["did"].append((d if isinstance(d, str) else (d[0] if d else ""))[:90])
                    elif isinstance(x, dict) and x.get("type") == "text":
                        cur["steps"][-1]["reply"] = x.get("text", "")[:300]
            continue
        if cur is None or (ts and last and (ts - last).total_seconds() > gap_s):
            if cur and len(cur["steps"]) >= min_msgs:
                out.append(cur)
            cur = {"start": ts.isoformat() if ts else "", "steps": []}
        cur["steps"].append({"human": t[:600], "ai": 0, "did": [], "reply": ""})
        last = ts
    if cur and len(cur["steps"]) >= min_msgs:
        out.append(cur)
    return out


def ask_claude(prompt, timeout=900):
    r = subprocess.run([CLAUDE, "-p", prompt], capture_output=True, text=True, timeout=timeout)
    if r.returncode != 0:
        raise RuntimeError(r.stderr[:300])
    t = r.stdout
    a, b = t.find("{"), t.rfind("}")
    return json.loads(t[a:b + 1])


CARD_PROMPT = """You analyze a log of one person working with an AI assistant (numbered steps: what the human wrote, what the AI did).
Label EVERY human step with exactly one type:
- instruction: asks for something new
- correction: rejects or fixes something the AI did
- approval: agrees or says it works
- context: adds information about the world the AI did not have
- test: reports trying something in reality and the result
Also split the work into 2 to 6 phases and say what the AI did and what the human did in each.
Return ONLY JSON: {"title":"short name of the work","project":"short name of the project or client this belongs to, the same way the person would say it","phases":[{"name":"...","ai":"what the AI did, 1 sentence","human":"what the human did, 1 sentence"}],"steps":[{"step":1,"type":"instruction|correction|approval|context|test","why":"taste|knowing people|reality test|facts|priority|direction (only for correction, context, test)","what":"what the human said, short, in English","reason":"what the human knew or saw that the AI did not (only for correction, context, test)"}],"rule":"one sentence: where to count on a human next time in similar work"}
Write in English, plain, no em dashes. Replace names of people with roles.

LOG:
"""


def analyze_block(b):
    log = "\n".join(f"STEP {i+1}\nHUMAN: {s['human']}\nAI actions: {s['ai']} ({'; '.join(s['did'])})\nAI replied: {s['reply'][:200]}" for i, s in enumerate(b["steps"]))
    card = ask_claude(CARD_PROMPT + log[:120000])
    card["moments"] = [s for s in card.get("steps", []) if s.get("type") in ("correction", "test", "context")]
    card["start"] = b["start"]
    card["ai_actions"] = sum(s["ai"] for s in b["steps"])
    card["human_steps"] = len(b["steps"])
    return card


def safe_analyze(b):
    try:
        return analyze_block(b)
    except Exception as e:
        return {"title": "(skipped: %s)" % str(e)[:60], "moments": [], "start": b["start"], "ai_actions": sum(s["ai"] for s in b["steps"]), "human_steps": len(b["steps"])}


MIRROR_PROMPT = """You build a private "creative mirror" for one creator from moments where they corrected, tested or added context to their AI assistant.
Philosophy: AI is the crew, the human holds the concept and the creative reins. Five human roles: Concept, Craft, Taste, People, Accountability.
This is a diagnosis, not praise. No compliments. Plain, specific, short sentences, no em dashes. Address the creator as "you".
Return ONLY JSON:
{"waste":[{"pattern":"a correction they keep repeating","how_often":"rough frequency","fix_rule":"one instruction for their AI that prevents it"}],
 "leaks":[{"area":"a creative role the AI ended up holding","evidence":"1 sentence with a real example","fix":"how to take it back","bring_in":"who should hold it (you, or a kind of human)"}],
 "blind_spots":[{"where":"a step that went unchecked in reality","evidence":"1 sentence","checkpoint":"the check to add"}],
 "this_week":"the single most valuable change to try this week"}
waste: 4 to 5 items. leaks: 2 to 4. blind_spots: 2 to 3.

MOMENTS:
"""


def esc(s):
    return html.escape(str(s or ""))


def render(mirror, trend, stats):
    css = (ASSETS_SRC / "imprint.css").read_text(encoding="utf-8")
    maxr = max([t["rate"] for t in trend] + [1])
    bars = "".join(
        f'<g><rect x="{i*52+6}" y="{140-round(t["rate"]/maxr*120)}" width="34" height="{round(t["rate"]/maxr*120)}" fill="#E05A43"/>'
        f'<text x="{i*52+23}" y="{134-round(t["rate"]/maxr*120)}" font-size="11" text-anchor="middle">{t["rate"]}</text>'
        f'<text x="{i*52+23}" y="158" font-size="10" text-anchor="middle" fill="#6b6b6b">{t["week"][5:].replace("-","/")}</text></g>'
        for i, t in enumerate(trend))
    waste = "".join(f'<div class="waste"><div><div class="p">{esc(w["pattern"])}</div><div class="o">{esc(w["how_often"])}</div></div><div class="f">{esc(w["fix_rule"])}</div></div>' for w in mirror.get("waste", []))
    leaks = "".join(f'<div class="leak"><div><div class="a">{esc(l["area"])}</div>{esc(l["evidence"])}</div><div><small>Take it back</small>{esc(l["fix"])}</div><div><small>Who should hold it</small>{esc(l["bring_in"])}</div></div>' for l in mirror.get("leaks", []))
    blind = "".join(f'<div class="blind"><b>{esc(b["where"])}</b>{esc(b["evidence"])}<br><span class="chk">Check: {esc(b["checkpoint"])}</span></div>' for b in mirror.get("blind_spots", []))
    return f"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your Imprint · People on the Prompt</title>
<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Inter:wght@400;600;800&display=swap" rel="stylesheet"><style>{css}</style>
<div class="hero"><div class="w"><div class="top"><img src="assets/logo.png" alt="People on the Prompt"><span>Private · only you see this</span></div>
<div class="kicker">Your Imprint · last {stats['days']} days</div><h1>Where your time goes, and where the reins slip.</h1>
<div class="nums"><div><b>{stats['rate']}</b><span>corrections per 100 AI actions</span></div><div><b>{stats['blocks']}</b><span>work blocks analyzed</span></div><div><b>{len(mirror.get('leaks', []))}</b><span>creative roles the AI took over</span></div></div></div></div>
<div class="w"><h2>Where you lose time</h2><p class="lead">Corrections you keep making. Each one comes with a rule for your AI.</p>{waste}
<h2>Where the reins slip</h2><p class="lead">Creative roles the AI ended up holding.</p>{leaks}
<h2>Corrections per 100 AI actions, by week</h2><p class="lead">Your baseline. Run Imprint again next week and see if the bars get shorter.</p>
<svg viewBox="0 0 {max(len(trend),1)*52+10} 165" width="100%" font-family="Inter">{bars}</svg>
<h2>Blind spots</h2><p class="lead">Steps where nobody checked reality.</p>{blind}
<div class="week"><div class="t">Try this week</div><p>{esc(mirror.get('this_week'))}</p></div>
<div class="sharecta"><b>See how you work:</b> your workflows, step by step, and who holds each step. <a href="workflows.html">How you work</a> · <a href="share.html">Choose what to share</a></div>
<footer>Built on your computer from your own sessions. The analysis ran through your own Claude account. Nothing was sent to People on the Prompt.</footer></div></html>"""


def main():
    ap = argparse.ArgumentParser(description="Imprint: your private creative mirror")
    ap.add_argument("--days", type=int, default=14)
    ap.add_argument("--max-blocks", type=int, default=60)
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--no-open", action="store_true")
    a = ap.parse_args()
    since = datetime.now(timezone.utc) - timedelta(days=a.days)
    sessions = [p for p in HOME.glob(".claude/projects/*/*.jsonl") if p.stat().st_mtime >= since.timestamp() and interactive(p)]
    all_blocks = [b for s in sessions for b in blocks(s, since)]
    all_blocks.sort(key=lambda b: b["start"], reverse=True)
    all_blocks = all_blocks[: a.max_blocks]
    if not all_blocks:
        sys.exit("No Claude Code work found in the last %d days." % a.days)
    print(f"Analyzing {len(all_blocks)} work blocks from {len(sessions)} sessions with your Claude. This takes a few minutes.", flush=True)
    CARDS.mkdir(parents=True, exist_ok=True)
    cards = []
    with ThreadPoolExecutor(max_workers=a.workers) as ex:
        for i, res in enumerate(ex.map(safe_analyze, all_blocks)):
            cards.append(res)
            print(f"  {i+1}/{len(all_blocks)} {res.get('title','')[:60]}", flush=True)
    (CARDS / "cards.json").write_text(json.dumps(cards, ensure_ascii=False, indent=1), encoding="utf-8")
    moments = [m for c in cards for m in c.get("moments", [])]
    corrections = len(moments)
    ai_total = sum(c["ai_actions"] for c in cards) or 1
    weeks = collections.defaultdict(lambda: [0, 0])
    for c in cards:
        d = parse_ts(c.get("start", ""))
        if not d:
            continue
        monday = (d - timedelta(days=d.weekday())).date().isoformat()
        weeks[monday][0] += len(c.get("moments", []))
        weeks[monday][1] += c["ai_actions"]
    trend = [{"week": k, "rate": round(v[0] / max(v[1], 1) * 100, 1)} for k, v in sorted(weeks.items())]
    lines = [f"{m.get('why')}: {m.get('what')} -> {m.get('reason','')}" for m in moments]
    mirror = ask_claude(MIRROR_PROMPT + "\n".join(lines[:1500]))
    stats = {"days": a.days, "rate": round(corrections / ai_total * 100, 1), "blocks": len(cards)}
    (OUT / "assets").mkdir(parents=True, exist_ok=True)
    for f in ASSETS_SRC.glob("*.png"):
        shutil.copy(f, OUT / "assets" / f.name)
    report = OUT / "imprint.html"
    report.write_text(render(mirror, trend, stats), encoding="utf-8")
    print("Finding your workflows...", flush=True)
    wf = build_workflows(cards, ask_claude)
    write_pages(OUT, cards, wf)
    rules = "# My rules for AI (from Imprint)\n\n" + "\n".join(f"- {w['fix_rule']}" for w in mirror.get("waste", [])) + "\n" + "\n".join(f"- Check: {b['checkpoint']}" for b in mirror.get("blind_spots", [])) + "\n"
    (OUT / "rules.md").write_text(rules, encoding="utf-8")
    (OUT / "mirror.json").write_text(json.dumps({"mirror": mirror, "trend": trend, "stats": stats}, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Done. Report: {report}\nHow you work: {OUT / 'workflows.html'}\nShare picker (optional): {OUT / 'share.html'}\nRules: {OUT / 'rules.md'}")
    if not a.no_open:
        webbrowser.open(report.as_uri())


if __name__ == "__main__":
    main()
