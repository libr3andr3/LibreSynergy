#!/usr/bin/env python3
"""Seed the sample community's chat: bot profile, the community space, its
rooms and a first set of pinned, useful messages. Idempotent: rooms are found
by alias, messages are only posted into rooms the bot has not written in yet.
Writes secrets/spaces.json + ANNOUNCE_ROOM like scripts/scaffold-matrix.sh."""
import json, os, re, sys, urllib.request, urllib.error, urllib.parse, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
env = {}
for line in (ROOT / "libresynergy.env").read_text().splitlines():
    m = re.match(r'^([A-Z_]+)="?([^"#]*)"?', line)
    if m: env[m.group(1)] = m.group(2).strip()
DOMAIN = env["LS_BASE_DOMAIN"]; SERVER = f"matrix.{DOMAIN}"; BRAND = env["LS_BRAND_NAME"]
SECRETS = ROOT / "secrets"; HS = "http://127.0.0.1:8008"
tok = re.search(r"(?m)^MATRIX_BOT_TOKEN=(.*)$", (SECRETS / "matrix.env").read_text()).group(1).strip()
BOT = f"@community-bot:{SERVER}"

def api(method, path, body=None, raw=None, ctype="application/json"):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    req = urllib.request.Request(HS + path, method=method, data=data,
        headers={"Authorization": f"Bearer {tok}", "Content-Type": ctype})
    try: return json.load(urllib.request.urlopen(req))
    except urllib.error.HTTPError as e:
        try: return {"_status": e.code, **json.loads(e.read() or b"{}")}
        except Exception: return {"_status": e.code}
q = urllib.parse.quote

r = api("POST", "/_matrix/client/v3/register", {"type": "m.login.application_service", "username": "community-bot"})
print("bot:", r.get("user_id") or r.get("errcode"))
api("PUT", f"/_matrix/client/v3/profile/{q(BOT)}/displayname", {"displayname": BRAND})
icon = ROOT / "www/brand/icon-192.png"
if icon.exists() and not api("GET", f"/_matrix/client/v3/profile/{q(BOT)}/avatar_url").get("avatar_url"):
    up = api("POST", "/_matrix/media/v3/upload?filename=icon.png", raw=icon.read_bytes(), ctype="image/png")
    if up.get("content_uri"): api("PUT", f"/_matrix/client/v3/profile/{q(BOT)}/avatar_url", {"avatar_url": up["content_uri"]})
AVATAR = api("GET", f"/_matrix/client/v3/profile/{q(BOT)}/avatar_url").get("avatar_url")

def room(alias, name, topic, space=False, parent=None, announce=False):
    full = f"#{alias}:{SERVER}"
    rid = api("GET", f"/_matrix/client/v3/directory/room/{q(full)}").get("room_id")
    if not rid:
        body = {"name": name, "topic": topic, "room_alias_name": alias, "preset": "public_chat", "visibility": "public",
                "initial_state": [{"type": "m.room.history_visibility", "state_key": "", "content": {"history_visibility": "shared"}}]}
        if AVATAR: body["initial_state"].append({"type": "m.room.avatar", "state_key": "", "content": {"url": AVATAR}})
        if space: body["creation_content"] = {"type": "m.space"}
        if announce: body["power_level_content_override"] = {"events_default": 50}
        rid = api("POST", "/_matrix/client/v3/createRoom", body).get("room_id")
        print(f"  created {full}: {rid}")
    else: print(f"  exists  {full}: {rid}")
    if parent and rid:
        api("PUT", f"/_matrix/client/v3/rooms/{q(parent)}/state/m.space.child/{q(rid)}", {"via": [SERVER], "suggested": True})
        api("PUT", f"/_matrix/client/v3/rooms/{q(rid)}/state/m.space.parent/{q(parent)}", {"via": [SERVER], "canonical": True})
    return rid

n = 0
def say(rid, text, html=None):
    global n; n += 1
    body = {"msgtype": "m.text", "body": text}
    if html: body.update({"format": "org.matrix.custom.html", "formatted_body": html})
    return api("PUT", f"/_matrix/client/v3/rooms/{q(rid)}/send/m.room.message/seed{n}", body).get("event_id")

def empty(rid):
    r = api("GET", f"/_matrix/client/v3/rooms/{q(rid)}/messages?dir=b&limit=30")
    return not any(e.get("type") == "m.room.message" for e in r.get("chunk", []))

space = room("community", BRAND, f"{env.get('LS_BRAND_TAGLINE','')} — everything below runs on this community's own hardware.", space=True)
welcome = room("welcome", "Welcome", "Start here: what this place is and how to find your way around.", parent=space)
general = room("general", "General", "The town square. Say hello, ask anything.", parent=space)
selfhost = room("self-hosting", "Self-hosting", "Running your own community: nodes, relays, DNS, backups. Bring your logs.", parent=space)
showtell = room("show-and-tell", "Show and tell", "Share the community you built, your setup, your brand.", parent=space)
announce = room("announcements", "Announcements", "Events, releases and news. Read-only; replies go in General.", parent=space, announce=True)

L = f"https://learn.{DOMAIN}/lms/courses"; M = f"https://meet.{DOMAIN}"; A = f"https://app.{DOMAIN}"
if empty(welcome):
    ev = say(welcome, f"Welcome to {BRAND}. This is the sample community: the same stack you can install for your own people, running here on a machine we own, behind a relay that never sees a plaintext byte.",
        f"<h3>Welcome to {BRAND}</h3><p>This is the sample community: the same stack you can install for your own people, running here on a machine we own, behind a relay that never sees a plaintext byte.</p>")
    say(welcome, f"One account opens everything. Chat is where you are now. The classroom is at {L}, meetings at {M}, and the app that ties them together at {A} (you can install it on your phone).",
        f"<p><b>One account opens everything.</b></p><ul><li><b>Chat</b> is where you are now.</li><li><b>Classroom</b>: <a href='{L}'>{L}</a></li><li><b>Meetings</b>: <a href='{M}'>{M}</a></li><li><b>The app</b> that ties them together: <a href='{A}'>{A}</a> (you can install it on your phone)</li></ul>")
    say(welcome, "Where to go next: General is the town square. Self-hosting is for questions about running your own. Show and tell is for what you built. Announcements is read-only.",
        "<p><b>Where to go next</b></p><ul><li><b>General</b> is the town square.</li><li><b>Self-hosting</b> is for questions about running your own.</li><li><b>Show and tell</b> is for what you built.</li><li><b>Announcements</b> is read-only.</li></ul>")
    if ev: api("PUT", f"/_matrix/client/v3/rooms/{q(welcome)}/state/m.room.pinned_events", {"pinned": [ev]})
if empty(general):
    say(general, "This room is open. Introduce yourself: who you are, and which community you would like to give a home of its own.")
if empty(selfhost):
    say(selfhost, "What you need to run this yourself: a domain, a small VPS with a public IPv4 address, and a machine at home or in the office with about 8 GB of RAM. The VPS only relays encrypted bytes; the certificates live on your machine.",
        "<p><b>What you need to run this yourself</b></p><ol><li>A domain name.</li><li>A small VPS with a public IPv4 address. It only relays encrypted bytes.</li><li>A machine at home or in the office with about 8 GB of RAM. The certificates live there.</li></ol>")
    say(selfhost, f"The step-by-step course is in the classroom: {L}. The source is at https://github.com/libr3andr3/LibreSynergy. When something fails, run `ls doctor` first and paste what it says here.",
        f"<p>The step-by-step course is in the <a href='{L}'>classroom</a>. The source is on <a href='https://github.com/libr3andr3/LibreSynergy'>GitHub</a>. When something fails, run <code>ls doctor</code> first and paste what it says here.</p>")
if empty(showtell):
    say(showtell, "Built a community on this stack? Post the address, a screenshot and one thing you changed. Brands, course ideas and odd hardware are all welcome.")
if empty(announce):
    say(announce, f"{DOMAIN} is back online as a living sample of the stack: sign-in, chat, classroom and meetings, all on our own hardware.",
        f"<p><b>{DOMAIN} is back online</b> as a living sample of the stack: sign-in, chat, classroom and meetings, all on our own hardware.</p>")

out = {"community_space": space, "free_rooms": [welcome, general, selfhost, showtell, announce]}
p = SECRETS / "spaces.json"; p.write_text(json.dumps(out, indent=2) + "\n"); os.chmod(p, 0o600)
ev = SECRETS / "events.env"
if ev.exists():
    lines = [l for l in ev.read_text().splitlines(True) if not l.startswith("ANNOUNCE_ROOM=")]
    ev.write_text("".join(lines).rstrip("\n") + f"\nANNOUNCE_ROOM={announce}\n"); os.chmod(ev, 0o600)
print("GENERAL_ROOM=" + general)
