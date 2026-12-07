#!/usr/bin/env python3
"""Give the community's owners their powers in every app.

authentik decides who an owner is: the members of the "authentik Admins" group
(the first person to register, plus anyone promoted later). The other apps do
not learn that from the login, so this script carries it over:

  • chat      — power level 100 in the community space and all of its rooms
                (rename, set topics, pin, post announcements, add rooms, moderate)
  • classroom — a Frappe user for the owner's email with the roles Moderator,
                Course Creator and System Manager (create and publish courses,
                manage the site). The account is matched by email on first login.

Idempotent; run it after the first signup and whenever the owners change:
    python3 scripts/sync-owners.py
"""
import json, re, subprocess, sys, urllib.request, urllib.error, urllib.parse, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
env = {}
for line in (ROOT / "libresynergy.env").read_text().splitlines():
    m = re.match(r'^([A-Z_]+)="?([^"#]*)"?', line)
    if m: env[m.group(1)] = m.group(2).strip()
PROJECT = env.get("LS_PROJECT_NAME") or "libresynergy"
SERVER = f"matrix.{env['LS_BASE_DOMAIN']}"; SECRETS = ROOT / "secrets"; HS = "http://127.0.0.1:8008"
SITE = re.sub(r"\$\{(\w+)\}", lambda m: env.get(m.group(1), ""), env.get("LS_LEARN") or "") or f"learn.{env['LS_BASE_DOMAIN']}"

def sh(*cmd, stdin=None):
    return subprocess.run(cmd, input=stdin, capture_output=True, text=True)

# ---- who owns this community ------------------------------------------------
code = ('from authentik.core.models import Group\n'
        'import json\n'
        'g = Group.objects.filter(name="authentik Admins").first()\n'
        'print("OWNERS", json.dumps([[u.username, u.email, u.name] for u in (g.users.filter(is_active=True) if g else []) if u.username != "akadmin" and u.email]))\n')
out = sh("docker", "exec", f"{PROJECT}-worker-1", "ak", "shell", "-c", code).stdout
m = re.search(r"^OWNERS (.*)$", out, re.M)
if not m: sys.exit("could not read the owners from authentik (is the stack up?)")
owners = json.loads(m.group(1))
if not owners: sys.exit("no owner yet: register the first account, then run this again")
print("owners:", ", ".join(o[0] for o in owners))

# ---- chat -------------------------------------------------------------------
tok = re.search(r"(?m)^MATRIX_BOT_TOKEN=(.*)$", (SECRETS / "matrix.env").read_text())
spaces = SECRETS / "spaces.json"
if tok and spaces.exists():
    tok = tok.group(1).strip(); q = urllib.parse.quote
    def api(method, path, body=None):
        req = urllib.request.Request(HS + path, method=method, data=json.dumps(body).encode() if body is not None else None,
            headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
        try: return json.load(urllib.request.urlopen(req))
        except urllib.error.HTTPError as e:
            try: return {"_status": e.code, **json.loads(e.read() or b"{}")}
            except Exception: return {"_status": e.code}
    s = json.loads(spaces.read_text())
    rooms = [s.get("community_space")] + list(s.get("free_rooms") or [])
    changed = 0
    for rid in filter(None, rooms):
        pl = api("GET", f"/_matrix/client/v3/rooms/{q(rid)}/state/m.room.power_levels")
        if "_status" in pl: print("  chat: cannot read power levels of", rid, pl.get("errcode")); continue
        users = pl.setdefault("users", {}); before = dict(users)
        for name, _, _ in owners: users[f"@{name}:{SERVER}"] = 100
        if users != before:
            r = api("PUT", f"/_matrix/client/v3/rooms/{q(rid)}/state/m.room.power_levels", pl)
            if "_status" in r: print("  chat: refused for", rid, r.get("errcode"), r.get("error")); continue
            changed += 1
    print(f"chat: owners are admins in {len(rooms)} rooms ({changed} updated)")
else:
    print("chat: skipped (no bot token or secrets/spaces.json — seed the chat first)")

# ---- classroom --------------------------------------------------------------
py = f'''
import json, frappe
frappe.init(site={SITE!r}, sites_path="/home/frappe/frappe-bench/sites"); frappe.connect()
frappe.set_user("Administrator")
for name, email, full in json.loads({json.dumps(json.dumps(owners))}):
    email = email.lower()
    if frappe.db.exists("User", email):
        u = frappe.get_doc("User", email); made = False
    else:
        u = frappe.get_doc({{"doctype": "User", "email": email, "first_name": full or name, "username": name,
                            "send_welcome_email": 0, "user_type": "System User"}})
        u.flags.no_welcome_mail = True; u.insert(ignore_permissions=True); made = True
    u.add_roles("Moderator", "Course Creator", "System Manager")
    print("classroom:", email, "created" if made else "updated")
frappe.db.commit()
'''
r = sh("docker", "exec", "-i", "-w", "/home/frappe/frappe-bench/sites", f"{PROJECT}-app-1", "/home/frappe/frappe-bench/env/bin/python", "-", stdin=py)
lines = [l for l in r.stdout.splitlines() if l.startswith("classroom:")]
print("\n".join(lines) if lines else "classroom: skipped or failed\n" + (r.stderr or r.stdout)[-600:])
