"""Seed the sample community's classroom: SSO login, site settings and one
real course built from docs/quickstart.md. Idempotent (matched by title).

Run on the node (copies itself into the app container):
  scripts/seed-classroom.sh
"""
import json, os, time
import frappe

BRAND = os.environ.get("LS_BRAND_NAME", "LibreSynergy")
DOMAIN = os.environ["LS_BASE_DOMAIN"]
AUTH = os.environ.get("LS_AUTH", "auth." + DOMAIN)
LEARN = os.environ.get("LS_LEARN", "learn." + DOMAIN)
TEACHER = "hello@" + DOMAIN

def blocks(*items):
    out = []
    for kind, text in items:
        if kind == "h": out.append({"type": "header", "data": {"text": text, "level": 2}})
        else: out.append({"type": "paragraph", "data": {"text": text}})
    return json.dumps({"time": int(time.time() * 1000), "blocks": out, "version": "2.29.0"})

COURSE = {
    "title": "Run your own community",
    "short_introduction": "From two fresh machines to a live, branded community on hardware you own. About thirty minutes.",
    "description": "<p>This course walks through the same install that runs this site: a small VPS that only relays encrypted bytes, a machine you own that holds the data and the certificates, and one config file that brands everything.</p><p>By the end you have sign-in, chat, a classroom and meetings behind your own domain, and you are its first member and its admin.</p>",
    "chapters": [
        ("Before you start", [
            ("What you are building", [
                ("p", "A community platform has four jobs: let people <b>sign in</b>, <b>talk</b>, <b>learn</b> and <b>meet</b>. This stack does each with a proven free-software project and joins them under one account."),
                ("h", "The shape"),
                ("p", "Your <b>node</b> is a machine you own: a mini-PC, an old desktop, an office server. It runs everything and holds every certificate."),
                ("p", "Your <b>relay</b> is the cheapest VPS you can rent. It has the public address and forwards encrypted traffic to the node through a WireGuard tunnel. It never sees a plaintext byte."),
                ("p", "The node needs no open ports. It works behind any home router."),
            ]),
            ("The three ingredients", [
                ("h", "1. A domain name"),
                ("p", "One you control, at a registrar where you can edit DNS records."),
                ("h", "2. A VPS"),
                ("p", "1 vCPU and 512 MB of RAM are enough. It needs a public IPv4 address and a fresh Debian 12+ or Ubuntu 22.04+ with root SSH access."),
                ("h", "3. A node"),
                ("p", "Aim for 8 GB of RAM and 100 GB of disk, with a fresh Debian 12+ or Ubuntu 22.04+. It can sit behind any router or CGNAT."),
            ]),
        ]),
        ("Install", [
            ("Prepare the relay and the node", [
                ("h", "Clone the repository on the node"),
                ("p", "<code>git clone https://github.com/libr3andr3/LibreSynergy libresynergy &amp;&amp; cd libresynergy</code>"),
                ("h", "Bootstrap the relay"),
                ("p", "<code>scripts/bootstrap-vps.sh root@YOUR_VPS_IP</code>"),
                ("p", "It installs WireGuard and the nginx relay on the VPS and prints the relay's public key. It is safe to run again."),
                ("h", "Bootstrap the node"),
                ("p", "<code>scripts/bootstrap-node.sh</code>"),
                ("p", "It installs Docker and WireGuard and brings the tunnel up. Check it with <code>ping -c 3 10.0.0.1</code> before you continue."),
            ]),
            ("One file brands everything", [
                ("p", "Copy <code>libresynergy.env.example</code> to <code>libresynergy.env</code> and set five things: your community's name, its tagline, your domain, your email and your time zone."),
                ("p", "Three colours and a <code>logo.svg</code> in <code>www/brand/</code> reskin the landing page, the app and the sign-in screen. Nothing customer-facing is edited by hand."),
                ("h", "Initialize and launch"),
                ("p", "<code>./bin/ls init</code> generates every secret and renders your branded pages."),
                ("p", "<code>./bin/ls up</code> starts the stack. The first launch pulls images and runs migrations; give it a few minutes."),
            ]),
            ("Point DNS and verify", [
                ("p", "Create A records for the bare domain and for <code>auth</code>, <code>matrix</code>, <code>chat</code>, <code>learn</code>, <code>meet</code> and <code>app</code>, all pointing at the <b>VPS</b>. A single wildcard record also works. Never point DNS at your node."),
                ("p", "Then run <code>./bin/ls doctor</code>. It checks the tunnel, every service, DNS, the relay and a real TLS connection from outside. Run it until everything is green."),
            ]),
        ]),
        ("Open the doors", [
            ("Register yourself: you are the admin", [
                ("p", "Put your own SMTP credentials in <code>secrets/email.env</code>. Sign-in codes travel through your mail account, nobody else's."),
                ("p", "Open <code>https://auth.YOUR-DOMAIN/if/flow/community-signup/</code>, pick a username, enter your email and type the code that arrives."),
                ("p", "<b>The first account registered becomes the admin.</b> There are no bootstrap passwords to copy. Everyone who registers after you is a member."),
            ]),
            ("Your first lap", [
                ("p", "Say hello in the chat. Create a first course in the classroom. Start a test meeting and invite one person."),
                ("p", "When something looks wrong, <code>./bin/ls doctor</code> is always the first move. Then ask in the Self-hosting room of this community's chat; bring the output."),
                ("h", "Back it up"),
                ("p", "<code>./bin/ls backup</code> archives the data and the secrets. Copy that file somewhere that is not the node."),
            ]),
        ]),
    ],
}

def run():
    frappe.flags.mute_emails = True
    # ---- site basics ---------------------------------------------------------
    frappe.conf.host_name = "https://" + LEARN
    ws = frappe.get_doc("Website Settings")
    ws.app_name = BRAND; ws.disable_signup = 1
    ws.app_logo = f"https://{DOMAIN}/brand/icon-192.png"; ws.favicon = f"https://{DOMAIN}/brand/favicon.ico"
    ws.footer_powered = "Powered by LibreSynergy"
    ws.save(ignore_permissions=True)
    # ---- one login: the community account (authentik OIDC) --------------------
    secret = os.environ.get("LS_OIDC_LEARN_SECRET")
    if secret:
        name = "authentik"
        key = frappe.get_doc("Social Login Key", name) if frappe.db.exists("Social Login Key", name) else frappe.new_doc("Social Login Key")
        key.update({
            "provider_name": key.provider_name or name, "enable_social_login": 1, "client_id": "learn", "client_secret": secret,
            "base_url": "https://" + AUTH, "custom_base_url": 1, "sign_ups": "Allow",
            "authorize_url": "/application/o/authorize/", "access_token_url": "/application/o/token/",
            "redirect_url": "/api/method/frappe.integrations.oauth2_logins.custom/authentik",
            "api_endpoint": "/application/o/userinfo/", "user_id_property": "sub",
            "auth_url_data": json.dumps({"response_type": "code", "scope": "openid profile email"}),
            "icon": "",   # Frappe prints the icon at full size inside the button
        })
        key.save(ignore_permissions=True)
        # The record keeps the name "authentik" (it is part of the callback
        # URL); only the label changes: "Login with <community name>".
        frappe.db.set_value("Social Login Key", key.name, "provider_name", BRAND)
        # One door: members sign in with the community account. No local
        # passwords, no second email-link login next to the community one.
        frappe.db.set_single_value("System Settings", "disable_user_pass_login", 1)
        frappe.db.set_single_value("System Settings", "login_with_email_link", 0)
    # ---- the teacher ---------------------------------------------------------
    if not frappe.db.exists("User", TEACHER):
        u = frappe.get_doc({"doctype": "User", "email": TEACHER, "first_name": BRAND, "send_welcome_email": 0,
                            "user_image": f"https://{DOMAIN}/brand/icon-192.png", "bio": "The team that runs this community."})
        u.insert(ignore_permissions=True)
        u.add_roles("Course Creator", "Moderator")
    # ---- the course ----------------------------------------------------------
    cname = frappe.db.get_value("LMS Course", {"title": COURSE["title"]})
    if not cname:
        c = frappe.get_doc({"doctype": "LMS Course", "title": COURSE["title"], "short_introduction": COURSE["short_introduction"],
            "description": COURSE["description"], "instructors": [{"instructor": TEACHER}], "status": "Approved",
            "published": 1, "published_on": frappe.utils.nowdate(), "featured": 1, "card_gradient": "Green",
            "tags": "self-hosting, getting started"})
        c.insert(ignore_permissions=True); cname = c.name
        for ctitle, lessons in COURSE["chapters"]:
            ch = frappe.get_doc({"doctype": "Course Chapter", "title": ctitle, "course": cname}).insert(ignore_permissions=True)
            for i, (ltitle, body) in enumerate(lessons):
                le = frappe.get_doc({"doctype": "Course Lesson", "title": ltitle, "chapter": ch.name, "course": cname,
                                     "content": blocks(*body), "include_in_preview": 1 if ctitle == COURSE["chapters"][0][0] else 0}).insert(ignore_permissions=True)
                ch.append("lessons", {"lesson": le.name})
            ch.save(ignore_permissions=True)
            c.reload(); c.append("chapters", {"chapter": ch.name}); c.save(ignore_permissions=True)
    # A seeded site is a finished site: without this the desk (/app) sends the
    # owner into Frappe's first-run setup wizard instead of the desk.
    for app in frappe.get_all("Installed Application", pluck="name"):
        frappe.db.set_value("Installed Application", app, "is_setup_complete", 1)
    try:
        frappe.db.set_single_value("System Settings", "setup_complete", 1)
    except Exception:
        pass
    frappe.db.commit()
    frappe.clear_cache()
    print("course:", cname, "| lessons:", frappe.db.count("Course Lesson", {"course": cname}))
