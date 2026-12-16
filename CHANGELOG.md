# Changelog

All notable changes to LibreSynergy are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project
adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Bring-up gaps found while redeploying libresynergy.org on a fresh data dir.

### Added

- **Livestreaming switch.** `LS_FEATURE_LIVE` in `libresynergy.env` shows or
  hides Live (OwnCast) on the landing and in the app; it used to be a hand edit
  in two templates. Default `false`.

### Changed

- OwnCast 0.2.3 -> 0.3.0.
- The app shell lets the embedded Live player go fullscreen and autoplay
  (`Permissions-Policy` only allowed Meet), and the `live.` vhost keeps
  OwnCast's own Content-Security-Policy next to `frame-ancestors`.

### Fixed

- **authentik pinned to 2025.2.3.** The `2025.2.4` tag on ghcr.io is a
  single-arch arm64 manifest; on amd64 nodes it pulled and crash-looped with
  `exec format error`.
- **Classroom survives a recreate.** The LMS app was fetched at first boot
  into the container layer, so it vanished on every `up --force-recreate`
  (and its frontend build failed without `socketio_port` and the `payments`
  app). `compose/learn/` now builds an image with the LMS baked in; the
  entrypoint seeds an empty sites volume, installs on first boot and serves
  with gunicorn instead of the werkzeug dev server (no debugger on a public
  host).
- **Identity blueprint re-applies cleanly.** The two expression policies were
  identified by pk, which authentik does not pin, so every re-apply failed with
  "Policy with this name already exists". They are now matched by name.
- `ls config` no longer fails on a fresh checkout: `jitsi-openid.env` has an
  example, and `jitsi.env.example` carries the JWT settings `AUTH_TYPE=jwt`
  needs.

- **Sign-up and sign-in work end to end** (found by walking the platform as a
  member and as an owner):
  - the landing's email form goes straight to the code step: the handle is
    derived from the address, an address that is already a member is sent to
    sign-in, and nobody retypes their email;
  - members no longer hit "Permission denied – Interface can only be accessed
    by internal users" after signing up: the brand has a default application
    (`community`, the app shell) and the first account is actually promoted to
    admin;
  - `compose/auth/` builds authentik 2025.2.3 with two upstream fixes: codes
    starting with `0` were refused ("Code does not match", one signup in ten),
    and signing in through `/application/launch/<slug>/` ended on "No variant
    of ChallengeTypes exists";
  - accounts get a display name (an empty one made the classroom's first
    login spin for minutes), sessions last 30 days.
- **The app knows who you are.** Arriving from the identity provider the shell
  adopts the session by itself (no "Connect" step), has an account menu, and
  its "Sign in" works whether or not a session already exists.
- **Sign out signs out of everything**: app, classroom
  (`lms.ls_signout.run`), web chat (`/public/signout.html`) and the identity
  provider, in one chain. Before, chat and classroom stayed signed in.
- **Classroom**: login page has its CSS again (asset index merged in the
  image) and a single community sign-in button; the desk opens instead of
  Frappe's setup wizard; CORS for the app shell.
- **Meetings**: host login no longer fails with "Missing Access Token Hash".
- **App shell**: served with `/brand` and `/app` from the www root (it rendered
  unstyled), no horizontal overflow on phones, real activity feed, Live hidden
  when the stream profile is off.

### Added

- **One login for every app**: `compose/blueprints/10-community-apps.yaml`
  creates the OAuth2 providers + applications for Matrix, the classroom and
  Jitsi, and sets the brand title/logo on the login screen. Client secrets
  come from `auth-secrets.env` (`LS_OIDC_*`).
- **Operator skins**: `apply-branding.sh` appends `www/brand/skin.css` (when
  present) to the generated `tokens.css` — fonts, surfaces and component
  tweaks beyond the three palette colours. `www/brand/skins/yaya.css` is the
  first one (Syne + Atkinson Hyperlegible Next, both OFL, in `www/brand/fonts`).
- `scripts/seed-community-chat.py` and `scripts/seed-classroom.sh`: optional
  starter content (a community space with five rooms and pinned guidance; a
  "Run your own community" course) plus the classroom's SSO key.
- `LS_SMTP_ALIAS_HOST` / `LS_SMTP_ALIAS_IP`: pin the SMTP hostname to a local
  hop when the mail server is only reachable from the node itself.

### Known gaps (not yet scripted)

- Synapse still needs a generated `homeserver.yaml`, the community-bot
  appservice registration (with a user and alias namespace) and the
  `oidc_providers` block by hand.
- `data/authentik/{media,certs}` are created root-owned by Docker; authentik
  (uid 1000) cannot write there until they are chowned.
- The app host must also serve `/brand/*` and `/app/*` from the www root; the
  stock `{$LS_APP}` block roots at `www/app` and leaves the shell unstyled.

### Operator notes

- `scripts/sync-owners.py` gives every member of "authentik Admins" owner
  rights in chat (power level 100) and in the classroom (creator roles). Run
  it after promoting someone.
- Every sign-in costs two Matrix logins (app + web chat) and a household or
  classroom shares one address: raise Synapse's `rc_login` (for example
  `address: {per_second: 0.5, burst_count: 30}`) before inviting groups.
- authentik is still 2025.2.3 with patches; moving to a current release is the
  right follow-up and lets `compose/auth/` go away.

## [1.4.0] — 2026-07-13

Community is free — premium tier removed.

- The member-facing premium tier is gone: the premium checkout is removed
  from the payments bridge, and membership-sync no longer gates rooms or
  courses — everything inside a community is free for its members.
- All member-facing upsells removed: the app shell's Premium view, nav
  entries, and "Go Premium" quick action (all languages), and the landing
  page's Premium card and links (`SW_VERSION` bumped to 1.3.0).
- `scaffold-matrix.sh` no longer creates the premium space/lounge;
  `docs/solana-usdc.md` (member USDC checkout) is deleted.
- Monetization moves to the operator level: people who deploy the stack pay
  for hosting. BTCPay/Monero stay in the stack as operator payment and
  donation infrastructure.

## [1.3.0] — 2026-07-07

Bringup, self-bootstrapped — and private money.

### Added

- **First registrant becomes the admin.** The identity layer now scaffolds
  itself from `compose/blueprints/00-community-identity.yaml` on authentik's
  first boot: signup flow, passwordless email-code login, `members`/`premium`
  groups, brand defaults — and the first account registered on a fresh
  instance lands in `authentik Admins`. Codes are sent through the
  operator's own SMTP credentials (`secrets/email.env`). No bootstrap
  passwords, no console steps.
- **`scripts/scaffold-matrix.sh`** — one command builds the chat structure:
  registers the community bot, creates the community space (#general,
  #welcome) and the premium space (+lounge), and writes `spaces.json` +
  `ANNOUNCE_ROOM` for the membership/events services.
- **Monero** (profile `xmr`, on top of `btcpay`): your own pruned monerod
  (~95 GB) + view-only wallet-rpc, picked up by BTCPay's Monero plugin —
  private payments where amounts and senders are shielded by default and
  no third party sees anything. `docs/monero.md`.

### Fixed

- Service-worker cache versioning: `SW_VERSION` bumped to 1.2.0 so installed
  PWAs drop the pre-panels shell. Rule: any change under `www/app/` ships
  with an `SW_VERSION` bump.

## [1.2.0] — 2026-07-07

A scope-and-trust release: the distribution now contains exactly the pieces a
creator or community needs to run their own livestream, courses, chat, and
payments — every service's source in the repo, every default neutral.

### Added

- **membership-sync and events sources** (`apps/membership_sync/`,
  `apps/events/`) now ship with the repo. Previously the payments unit said
  "copy them from your running instance" — unacceptable for code that moves
  people in and out of a paid tier. Both are short, pure-stdlib, and readable.
- **`ls init` renders the branded pages** — templates under `www/` render at
  init (previously only via `ls brand`), so a fresh install serves your brand,
  not placeholder files.
- Payments/membership/events services now receive their hostnames, brand
  name, price, and group names from `libresynergy.env` via compose — no
  per-app configuration to keep in sync.

### Changed

- **Creator-first README** — the front door now speaks to the person whose
  livestream, course, and paid community this runs, without dropping the
  community/municipality story.
- Secrets examples (`secrets/*.example`) now use exactly the variable names
  the services read (`AUTHENTIK_URL`, `ANNOUNCE_ROOM`, `EVENTS_ADMIN_TOKEN`,
  Frappe API keys), so following the examples produces a working install.
- All personal/flagship defaults removed from code and docs: hardcoded
  domains, example IPs, container names, watermark text, and the internal
  codename for the relay pattern. Rendered brand artifacts (`www/index.html`
  and friends) are no longer tracked — only their `*.template.*` sources are.
- `deploy-node.sh` requires an explicit `NODE_DIR` instead of assuming the
  flagship's paths; `ls-route` derives the Caddy container from the compose
  project name.

### Removed

- **Minecraft PoC** (`profile: games`), its docs, and its DNS automation —
  out of scope for the distribution. The raw-TCP routing pattern it
  demonstrated is documented with the livestream RTMP ingest instead.
- **Operator MCP tool** (`tools/verypowerful-mcp.py`) — flagship-operations
  tooling, not part of the community stack.
- **Personal jobs-board service** from the edge unit and Caddyfile — its
  source was never in the repo, so a fresh clone could not build it.

## [1.1.0] — 2026-07-05

Everything the flagship instance (yaya.sh) proved in production, folded back
into the portable distribution — plus the peer-to-peer sovereignty layer.

### Added

- **Passwordless auth** — email security-code signup and login flows for
  Authentik (usernames sync to Matrix; no passwords to leak).
- **Livestreaming** (`profile: stream`) — OwnCast unit: RTMP ingest, HLS out,
  live chat; embeddable in the app shell. `docs/livestreaming.md`.
- **Payments, both rails** — Stripe (card) alongside BTCPay (BTC + Monero),
  both settling to the same Authentik entitlement group.
- **Admin dashboard** (`profile: admin`) — first-party panel behind SSO for
  branding, sponsors, site banner, and Matrix announcements.
- **Course VOD swarm** (`profile: vod`) — sovereign WebTorrent tracker; static
  lessons peer-seeded PeerTube-style with an always-available origin webseed.
  `docs/peertube-layer.md`.
- **The mesh** (`mesh/`) — Ed25519 content signing for creator provenance, a
  STUN-style NAT-traversing rendezvous, and a segment relay. Web-onboarding →
  P2P funnel; measured crypto overhead in `docs/architecture-mesh.md`.
- **Operator MCP tool** (`tools/verypowerful-mcp.py`) — Cloudflare DNS, relay
  SNI/L4 routes, and Caddy vhosts as one AI-operator tool surface.
- **DNS automation** (`scripts/cf-dns-sync.sh`) — idempotently create every
  host record in a Cloudflare zone (DNS-only; TLS stays on your node).

## [1.0.0] — 2026-07-03

First portable release. LibreSynergy graduates from a proven single-instance
deployment to a white-label distribution: any community can now install it
on its own domain and hardware with one config file and one command.

### Added

- **White-label portability.** Every host path, domain, email, and address
  is parameterized (`LS_DATA_DIR`, `LS_WWW_DIR`, `LS_SECRETS_DIR`,
  `LS_BASE_DOMAIN` and per-service hostnames, `LS_ADMIN_EMAIL`, `LS_WG_IP`,
  `LS_RELAY_WG_IP`, `LS_TZ`). Nothing instance-specific remains in the
  distribution.
- **Secrets scaffolding.** All credentials moved out of compose files into
  `${LS_SECRETS_DIR}/*.env` (mode 600), generated by `ls init`; the repo
  ships only `secrets/*.env.example` templates with generation instructions.
- **Generic TCP/UDP routing.** `ls-route` manages both hostname-routed web
  services (Caddy vhost + relay SNI map) and port-routed stream services
  (relay nginx stream to a WireGuard-bound port on the node), keeping both
  machines' configs generated from one source.
- **Minecraft proof of concept** for stream routing: binds `${LS_WG_IP}:25565`,
  relayed as raw TCP through the VPS, enabled via the `games` profile.
- **Compose profiles** for optional features: `payments` (BTCPay bridge,
  membership sync, events), `files` (Filebrowser), `games` (Minecraft).
  Core services (edge, SSO, chat, classroom, webinars) are always on.
- **Bootstrap and lifecycle tooling.** `scripts/bootstrap-vps.sh`,
  `scripts/bootstrap-node.sh`, and the `ls` CLI (`init`, `up`, `down`,
  `doctor`) take two fresh machines to a live community in about 30 minutes.
- **Full documentation set:** quickstart, architecture, add-a-service
  runbook (web and TCP), operations (backups, updates, rotation, known
  gotchas), and an honest security model.

### Changed

- The canonical loopback port map (Authentik 8300/9443, Synapse 8008,
  Frappe LMS 8100, Jitsi 8200, Cinny 8114, LiteLLM 4000, Open WebUI 3000,
  landing 9091/9092/9102, BTCPay 8500, membership-sync 9101, Minecraft
  25565) is now documented as a stable convention across installs.
- Data subpaths under `${LS_DATA_DIR}` are preserved from the original
  deployment, so an existing instance migrates by setting the `LS_*`
  variables to its current locations — volumes are found in place, no data
  moves.

### Security

- TLS terminates only on the operator's node; the VPS relays ciphertext by
  SNI and holds no keys, certificates, or plaintext.
- Synapse admin API blocked at the Caddy edge; all services loopback-bound
  except explicit WireGuard stream binds; security headers applied at the
  edge; no inline secrets anywhere in the distribution.
