/* ============================================================================
   LibreSynergy app shell — shell.js
   Brand-agnostic: reads all operator values from window.LS (baked into
   index.html by apply-branding.sh), so this file ships identically for every
   operator and caches hard. No frameworks; network calls are the member's own
   Matrix session and, only when features.live is on, the OwnCast status poll.
   ~ vanilla ES2020.
   ============================================================================ */
(() => {
  "use strict";

  const LS = window.LS || { brand: "", tagline: "", poweredBy: "", urls: {} };
  const $  = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  // Optional services, switched by the operator in window.LS.features.
  const FEAT_LIVE = !!(LS.features && LS.features.live);

  /* =========================================================================
     i18n — en / es / fr picked from navigator.language, default en.
     ========================================================================= */
  const STRINGS = {
    en: {
      "a11y.skip": "Skip to content",
      "nav.home": "Home", "nav.chat": "Chat", "nav.learn": "Learn",
      "nav.meet": "Meet", "nav.live": "Live",
      "topbar.search": "Search", "topbar.notifications": "Notifications", "topbar.account": "Account",
      "common.new_tab": "Open in a new tab", "common.close": "Close",
      "common.got_it": "Got it", "common.powered_by": "Powered by",
      "greet.welcome": "Welcome", "greet.welcome_name": "Welcome, {name}",
      "home.hero_line": "Chat, classes, rooms and live — your whole community, one app.",
      "home.hero_line_nolive": "Chat, classes and video rooms — your whole community, one app.",
      "home.quick_title": "Jump in",
      "home.activity_title": "What’s happening",
      "live.now": "Live now",
      "live.offline_title": "The stage is quiet",
      "live.offline_body": "Nobody is streaming right now. This lights up the second a stream starts.",
      "live.watch": "Watch", "live.viewers": "watching",
      "qa.chat_t": "Talk to everyone", "qa.chat_b": "Rooms, DMs and threads — encrypted, yours.",
      "qa.learn_t": "Keep learning", "qa.learn_b": "Courses and lessons from your community.",
      "qa.meet_t": "Meet face to face", "qa.meet_b": "Instant video rooms — no account juggling.",
      "qa.live_t": "Watch the stream", "qa.live_b": "Live shows, events and drop-ins.",
      "panel.opens": "Opens in a new tab — your sign-in carries over.",
      "panel.chat_title": "Your community chat",
      "panel.chat_body": "Every room, DM and thread lives on your own Matrix server — end-to-end encrypted. Nobody reads it but you.",
      "panel.chat_f1": "Encrypted rooms & DMs", "panel.chat_f2": "Threads, reactions, media",
      "panel.chat_f3": "Your data, on your server", "panel.chat_cta": "Open Chat",
      "panel.learn_title": "The classroom",
      "panel.learn_body": "Structured courses from your community — video lessons, quizzes, and progress that follows you across devices.",
      "panel.learn_f1": "Courses & cohorts", "panel.learn_f2": "Progress tracking",
      "panel.learn_f3": "Certificates", "panel.learn_cta": "Open Learn",
      "install.button": "Install", "install.done": "Installed — see you on your home screen!",
      "ios.title": "Add to your Home Screen",
      "ios.s1": "Tap the Share button", "ios.s2": "Choose “Add to Home Screen”",
      "ios.s3": "Open it from your home screen",
      "search.placeholder": "Search apps, actions…",
      "search.hint": "↑↓ to navigate · ↵ to open · esc to close",
      "search.empty": "No matches — try another word.",
      "search.install": "Install the app",
      "account.signed_in_as": "Signed in as", "account.sign_in": "Sign in",
      "account.sign_out": "Sign out", "account.signing_out": "Signing out…",
      "search.hint_view": "View", "search.hint_link": "New tab",
      "bell.empty": "You’re all caught up.",
      "net.offline": "You’re offline — some things may be unavailable.",
      "net.online": "Back online.",
      "common.expand": "Expand", "common.open_full": "Open full app",
      "panel.loading": "Loading…",
      "panel.error_title": "Couldn’t load this panel",
      "panel.error_body": "Something went wrong loading this. You can still open the full app in a new tab.",
      "panel.open_full": "Open full app",
      "chat.sso_failed": "Sign-in didn’t finish. Please try again."
    },
    es: {
      "a11y.skip": "Saltar al contenido",
      "nav.home": "Inicio", "nav.chat": "Chat", "nav.learn": "Aprender",
      "nav.meet": "Reunión", "nav.live": "En vivo",
      "topbar.search": "Buscar", "topbar.notifications": "Notificaciones", "topbar.account": "Cuenta",
      "common.new_tab": "Abrir en una pestaña nueva", "common.close": "Cerrar",
      "common.got_it": "Entendido", "common.powered_by": "Con tecnología de",
      "greet.welcome": "Te damos la bienvenida", "greet.welcome_name": "Hola, {name}",
      "home.hero_line": "Chat, clases, salas y directos — toda tu comunidad en una sola app.",
      "home.hero_line_nolive": "Chat, clases y salas de video — toda tu comunidad en una sola app.",
      "home.quick_title": "Entra ya",
      "home.activity_title": "Qué está pasando",
      "live.now": "En vivo",
      "live.offline_title": "El escenario está en calma",
      "live.offline_body": "Nadie está transmitiendo ahora. Esto se enciende en cuanto empiece un directo.",
      "live.watch": "Ver", "live.viewers": "viendo",
      "qa.chat_t": "Habla con todos", "qa.chat_b": "Salas, mensajes e hilos — cifrados y tuyos.",
      "qa.learn_t": "Sigue aprendiendo", "qa.learn_b": "Cursos y lecciones de tu comunidad.",
      "qa.meet_t": "Cara a cara", "qa.meet_b": "Salas de video al instante, sin líos de cuentas.",
      "qa.live_t": "Mira el directo", "qa.live_b": "Shows en vivo, eventos y visitas.",
      "panel.opens": "Se abre en una pestaña nueva — tu sesión te acompaña.",
      "panel.chat_title": "El chat de tu comunidad",
      "panel.chat_body": "Cada sala, mensaje e hilo vive en tu propio servidor Matrix — cifrado de extremo a extremo. Nadie más lo lee.",
      "panel.chat_f1": "Salas y mensajes cifrados", "panel.chat_f2": "Hilos, reacciones, multimedia",
      "panel.chat_f3": "Tus datos, en tu servidor", "panel.chat_cta": "Abrir el chat",
      "panel.learn_title": "El aula",
      "panel.learn_body": "Cursos estructurados de tu comunidad — lecciones en video, cuestionarios y progreso que te sigue en todos tus dispositivos.",
      "panel.learn_f1": "Cursos y cohortes", "panel.learn_f2": "Seguimiento de progreso",
      "panel.learn_f3": "Certificados", "panel.learn_cta": "Abrir el aula",
      "install.button": "Instalar", "install.done": "¡Instalada! Nos vemos en tu pantalla de inicio.",
      "ios.title": "Añádela a tu pantalla de inicio",
      "ios.s1": "Toca el botón Compartir", "ios.s2": "Elige “Añadir a pantalla de inicio”",
      "ios.s3": "Ábrela desde tu pantalla de inicio",
      "search.placeholder": "Buscar aplicaciones, acciones…",
      "search.hint": "↑↓ para navegar · ↵ para abrir · esc para cerrar",
      "search.empty": "Sin resultados — prueba otra palabra.",
      "search.install": "Instalar la app",
      "account.signed_in_as": "Sesión iniciada como", "account.sign_in": "Iniciar sesión",
      "account.sign_out": "Cerrar sesión", "account.signing_out": "Cerrando sesión…",
      "search.hint_view": "Ver", "search.hint_link": "Pestaña nueva",
      "bell.empty": "Estás al día.",
      "net.offline": "Sin conexión — puede que algo no esté disponible.",
      "net.online": "De vuelta en línea.",
      "common.expand": "Ampliar", "common.open_full": "Abrir la app completa",
      "panel.loading": "Cargando…",
      "panel.error_title": "No se pudo cargar este panel",
      "panel.error_body": "Algo salió mal al cargar. Aún puedes abrir la app completa en una pestaña nueva.",
      "panel.open_full": "Abrir la app completa",
      "chat.sso_failed": "El inicio de sesión no se completó. Inténtalo de nuevo."
    },
    fr: {
      "a11y.skip": "Aller au contenu",
      "nav.home": "Accueil", "nav.chat": "Chat", "nav.learn": "Apprendre",
      "nav.meet": "Réunion", "nav.live": "Direct",
      "topbar.search": "Rechercher", "topbar.notifications": "Notifications", "topbar.account": "Compte",
      "common.new_tab": "Ouvrir dans un nouvel onglet", "common.close": "Fermer",
      "common.got_it": "Compris", "common.powered_by": "Propulsé par",
      "greet.welcome": "Bienvenue", "greet.welcome_name": "Bienvenue, {name}",
      "home.hero_line": "Chat, cours, salles et direct — toute votre communauté, une seule app.",
      "home.hero_line_nolive": "Chat, cours et salles vidéo — toute votre communauté, une seule app.",
      "home.quick_title": "Plongez",
      "home.activity_title": "Quoi de neuf",
      "live.now": "En direct",
      "live.offline_title": "La scène est calme",
      "live.offline_body": "Personne ne diffuse pour l’instant. Tout s’allume dès qu’un direct démarre.",
      "live.watch": "Regarder", "live.viewers": "spectateurs",
      "qa.chat_t": "Parlez à tout le monde", "qa.chat_b": "Salons, messages et fils — chiffrés, à vous.",
      "qa.learn_t": "Continuez d’apprendre", "qa.learn_b": "Cours et leçons de votre communauté.",
      "qa.meet_t": "En face à face", "qa.meet_b": "Salles vidéo instantanées, sans jongler de comptes.",
      "qa.live_t": "Regardez le direct", "qa.live_b": "Émissions, événements et passages en direct.",
      "panel.opens": "S’ouvre dans un nouvel onglet — votre session vous suit.",
      "panel.chat_title": "Le chat de votre communauté",
      "panel.chat_body": "Chaque salon, message et fil vit sur votre propre serveur Matrix — chiffré de bout en bout. Personne d’autre ne le lit.",
      "panel.chat_f1": "Salons et messages chiffrés", "panel.chat_f2": "Fils, réactions, médias",
      "panel.chat_f3": "Vos données, sur votre serveur", "panel.chat_cta": "Ouvrir le chat",
      "panel.learn_title": "La salle de classe",
      "panel.learn_body": "Des cours structurés de votre communauté — leçons vidéo, quiz et progression qui vous suit sur tous vos appareils.",
      "panel.learn_f1": "Cours et cohortes", "panel.learn_f2": "Suivi de progression",
      "panel.learn_f3": "Certificats", "panel.learn_cta": "Ouvrir les cours",
      "install.button": "Installer", "install.done": "Installée — rendez-vous sur votre écran d’accueil !",
      "ios.title": "Ajoutez-la à votre écran d’accueil",
      "ios.s1": "Touchez le bouton Partager", "ios.s2": "Choisissez « Sur l’écran d’accueil »",
      "ios.s3": "Ouvrez-la depuis votre écran d’accueil",
      "search.placeholder": "Rechercher applis, actions…",
      "search.hint": "↑↓ pour naviguer · ↵ pour ouvrir · échap pour fermer",
      "search.empty": "Aucun résultat — essayez un autre mot.",
      "search.install": "Installer l’app",
      "account.signed_in_as": "Connecté en tant que", "account.sign_in": "Se connecter",
      "account.sign_out": "Se déconnecter", "account.signing_out": "Déconnexion…",
      "search.hint_view": "Voir", "search.hint_link": "Nouvel onglet",
      "bell.empty": "Vous êtes à jour.",
      "net.offline": "Hors ligne — certaines choses peuvent être indisponibles.",
      "net.online": "De retour en ligne.",
      "common.expand": "Agrandir", "common.open_full": "Ouvrir l’app complète",
      "panel.loading": "Chargement…",
      "panel.error_title": "Impossible de charger ce panneau",
      "panel.error_body": "Le chargement a échoué. Vous pouvez tout de même ouvrir l’app complète dans un nouvel onglet.",
      "panel.open_full": "Ouvrir l’app complète",
      "chat.sso_failed": "La connexion n’a pas abouti. Réessayez."
    }
  };

  const lang = (() => {
    const l = (navigator.language || "en").slice(0, 2).toLowerCase();
    return STRINGS[l] ? l : "en";
  })();
  const t = (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? key;

  function applyI18n() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => {
      el.textContent = t((!FEAT_LIVE && el.dataset.i18nNolive) || el.dataset.i18n);
    });
    $$("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  }

  /* =========================================================================
     Greeting — by handle when the Matrix session tells us who this is,
     a plain "Welcome" otherwise (no guessing, no time-of-day familiarity).
     ========================================================================= */
  function updateGreeting() {
    const el = $("[data-greeting]");
    if (!el) return;
    const name = ctx.user && ctx.user.displayName;
    el.textContent = name ? t("greet.welcome_name").replace("{name}", name) : t("greet.welcome");
    if (name) el.title = el.textContent; else el.removeAttribute("title");
  }

  /* =========================================================================
     Router — hash-based (#/home … #/live); keeps views mounted so embedded
     calls / streams survive navigation.
     ========================================================================= */
  const VIEWS = ["home", "chat", "learn", "meet"].concat(FEAT_LIVE ? ["live"] : []);
  let currentView = "";

  function mountEmbed(section) {
    const url = section.dataset.embed;
    if (!url || section.dataset.mounted) return;
    section.dataset.mounted = "1";
    const wrap = $(".embed-wrap", section);
    const loading = $(".embed-loading", section);
    const frame = document.createElement("iframe");
    frame.src = url;
    frame.title = t("nav." + section.dataset.view);
    if (section.dataset.allow) frame.allow = section.dataset.allow;
    frame.setAttribute("allowfullscreen", "");
    frame.referrerPolicy = "origin";
    frame.addEventListener("load", () => { if (loading) loading.classList.add("is-done"); });
    wrap.appendChild(frame);
  }

  function show(name) {
    if (!VIEWS.includes(name)) {
      name = "home";
      if (location.hash && location.hash !== "#/home") history.replaceState(null, "", "#/home");
    }
    if (name === "home") loadActivity();
    if (name === currentView) return;
    const prev = currentView;
    currentView = name;

    // Tear down the panel we are leaving (contract: unmount on view switch).
    if (PANEL_VIEWS.includes(prev)) unmountPanel(prev);

    $$(".view").forEach((sec) => {
      sec.classList.toggle("is-active", sec.dataset.view === name);
    });
    $$("[data-nav]").forEach((a) => {
      if (a.dataset.nav === name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });

    const active = $(`.view[data-view="${name}"]`);
    if (active) {
      mountEmbed(active);                          // Meet keeps its long-lived iframe
      if (PANEL_VIEWS.includes(name)) mountPanel(name); // Chat / Learn / Live panels
    }

    document.title = name === "home" ? LS.brand : `${t("nav." + name)} · ${LS.brand}`;
    const content = $("#content");
    if (content) content.scrollTop = 0;
    window.scrollTo({ top: 0 });
  }

  function route() {
    const name = location.hash.replace(/^#\/?/, "").split("?")[0] || "home";
    show(name);
  }
  window.addEventListener("hashchange", route);

  /* =========================================================================
     PANELS + shared ctx — the shell dynamically imports the native panel
     modules (chat / courses / live) and mounts them into each view's
     [data-panel-root]. It owns the Matrix SSO handshake and the expand chrome.
     Panels receive ONE stable `ctx` object; its `.matrix` / `.user` are mutated
     in place as auth resolves, so a panel that keeps a reference sees updates.

     ctx = { lang, t, user, matrix, endpoints, onExpand, connectMatrix }
       matrix        : { baseUrl, token, userId, room } | null
       connectMatrix : () => Promise<matrix>   (SSO bounce; resolves once set)
       onExpand      : (target) => void   target = URL | "#/view" | view name |
                                          { url, fullbleed:true, title }
     ========================================================================= */
  const PANEL_VIEWS = ["chat", "learn"].concat(FEAT_LIVE ? ["live"] : []);
  const PANEL_MODULES = {
    chat:  "./panels/chat.js",
    learn: "./panels/courses.js",
    live:  "./panels/live.js",
  };
  const panelModules = Object.create(null); // name -> loaded ES module (import cache)
  const panelSeq = Object.create(null);     // name -> mount generation (race guard)

  /* ---- Matrix config (white-label safe: derives from host if left unbaked) -- */
  const MX_KEY = "ls_matrix";
  const noPh = (v) => (typeof v === "string" && !v.includes("__") ? v : "");
  function matrixBase() {
    const u = noPh(LS.urls && LS.urls.matrix);
    if (/^https?:\/\//i.test(u)) return u.replace(/\/+$/, "");
    const h = location.hostname;
    const base = h.startsWith("app.") ? h.slice(4) : h;
    return `https://matrix.${base}`;
  }
  function matrixRoom() {
    const r = noPh(LS.matrix && LS.matrix.room);
    return r && (r[0] === "!" || r[0] === "#") ? r : null;
  }
  const MX_SSO_PROVIDER = noPh(LS.matrix && LS.matrix.ssoProvider) || "oidc-authentik";
  const siteBase = () => { const h = location.hostname; return h.startsWith("app.") ? h.slice(4) : h; };
  function authBase() {
    const u = noPh(LS.urls && LS.urls.auth);
    return (/^https?:\/\//i.test(u) ? u : `https://auth.${siteBase()}`).replace(/\/+$/, "");
  }
  // The app launcher at the identity provider works in both states: signed out
  // it asks for the email code first, signed in it comes straight back here
  // with ?from=auth — and the shell then picks the session up (see below).
  const signInUrl = () => authBase() + "/application/launch/community/";
  const signOutUrl = () => authBase() + "/flows/-/default/invalidation/";
  // Base URL of a sibling service (chat, learn…): the configured one, else
  // the conventional <name>.<domain>.
  function svcBase(name) {
    const u = noPh(LS.urls && LS.urls[name]);
    return (/^https?:\/\//i.test(u) ? u : `https://${name}.${siteBase()}`).replace(/\/+$/, "");
  }
  // Web-client deep link into the community space: chat.<domain>/<encoded #alias>/
  function chatSpaceUrl() {
    const base = (noPh(LS.urls && LS.urls.chat) || `https://chat.${siteBase()}`).replace(/\/+$/, "");
    const alias = noPh(LS.matrix && LS.matrix.spaceAlias);
    return /^[#!][^:]+:./.test(alias) ? `${base}/${encodeURIComponent(alias)}/` : base;
  }
  const mxLocalpart = (id) => { const m = /^@([^:]+):/.exec(id || ""); return m ? m[1] : (id || ""); };

  function loadMatrixSession() {
    try {
      const s = JSON.parse(localStorage.getItem(MX_KEY) || "null");
      if (s && s.access_token && s.user_id) return s;
    } catch (_) { /* corrupt / unavailable */ }
    return null;
  }
  const matrixFromSession = (s) =>
    s ? { baseUrl: matrixBase(), token: s.access_token, userId: s.user_id, room: matrixRoom() } : null;

  /* ---- endpoints handed to panels ------------------------------------------- */
  const endpoints = {
    app: LS.urls.app, chat: LS.urls.chat, learn: LS.urls.learn,
    meet: LS.urls.meet, live: LS.urls.live,
    auth: LS.urls.auth, matrix: matrixBase(), ssoProvider: MX_SSO_PROVIDER,
    chatSpace: chatSpaceUrl(),
  };

  /* ---- the single shared ctx ------------------------------------------------ */
  const bootSession = loadMatrixSession();
  const ctx = {
    lang,
    t,
    endpoints,
    user: bootSession
      ? { id: bootSession.user_id, displayName: mxLocalpart(bootSession.user_id) }
      : null,
    matrix: matrixFromSession(bootSession),
    matrixPending: false, // true while an SSO return token is being exchanged
    connectMatrix,   // fn declarations below are hoisted
    clearMatrix: clearMatrixSession, // drop a dead/ended session everywhere
    onExpand,
  };

  /* ---- Matrix SSO handshake ------------------------------------------------- */
  let matrixExchange = null; // in-flight Promise while a return token is exchanged

  function setMatrixConnected(session) {
    ctx.matrix = matrixFromSession(session);
    ctx.user = { id: session.user_id, displayName: mxLocalpart(session.user_id) };
    ctx.matrixPending = false;
    sessionChanged();
  }

  // Session ended (sign-out, 401 / M_UNKNOWN_TOKEN, other tab): forget it and
  // let every surface fall back to its signed-out state.
  function clearMatrixSession() {
    try { localStorage.removeItem(MX_KEY); } catch (_) { /* private mode */ }
    ctx.matrix = null;
    ctx.user = null;
    ctx.matrixPending = false;
    sessionChanged();
  }

  function sessionChanged() {
    updateGreeting();
    updateAccountUI();
    loadActivity();
    // Mounted panels (chat) listen and re-render: detail = ctx.matrix | null.
    document.dispatchEvent(new CustomEvent("ls:matrix", { detail: ctx.matrix }));
  }

  // A Matrix response that means "this token is dead".
  async function isAuthFailure(res) {
    if (!res || res.ok) return false;
    if (res.status === 401) return true;
    try {
      const j = await res.clone().json();
      return !!j && (j.errcode === "M_UNKNOWN_TOKEN" || j.errcode === "M_MISSING_TOKEN");
    } catch (_) { return false; }
  }

  // Another tab signed in or out: follow it.
  window.addEventListener("storage", (e) => {
    if (e.key !== MX_KEY) return;
    const s = loadMatrixSession();
    if (s && (!ctx.matrix || ctx.matrix.token !== s.access_token)) setMatrixConnected(s);
    else if (!s && ctx.matrix) clearMatrixSession();
  });

  async function exchangeLoginToken(token) {
    const res = await fetch(matrixBase() + "/_matrix/client/v3/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "m.login.token", token }),
    });
    if (!res.ok) throw new Error("matrix login " + res.status);
    const data = await res.json();
    const session = {
      access_token: data.access_token, user_id: data.user_id,
      device_id: data.device_id, home_server: data.home_server,
    };
    localStorage.setItem(MX_KEY, JSON.stringify(session));
    setMatrixConnected(session);
    return ctx.matrix;
  }

  function stripMatrixParams() {
    const url = new URL(location.href);
    let touched = false;
    for (const k of ["mx_sso", "loginToken"]) {
      if (url.searchParams.has(k)) { url.searchParams.delete(k); touched = true; }
    }
    if (touched) history.replaceState(null, "", url.pathname + url.search + url.hash);
  }

  // On return from the SSO bounce (?mx_sso=1&loginToken=…): swap the one-time
  // token for a session, persist it, strip the params. Runs before route().
  function handleMatrixReturn() {
    const p = new URLSearchParams(location.search);
    const token = p.get("loginToken");
    if (p.get("mx_sso") === "1" && token) {
      ctx.matrixPending = true;
      matrixExchange = exchangeLoginToken(token)
        .catch((err) => {
          console.error("Matrix SSO exchange failed", err);
          toast(t("chat.sso_failed"));
          // let the next "Sign in" in this tab try again (see adoptSignIn)
          try { sessionStorage.removeItem("ls_adopt"); } catch (_) { /* unavailable */ }
          ctx.matrixPending = false;
          document.dispatchEvent(new CustomEvent("ls:matrix", { detail: null }));
          return null;
        })
        .finally(() => { ctx.matrixPending = false; stripMatrixParams(); matrixExchange = null; });
    } else if (p.has("mx_sso") || p.has("loginToken")) {
      stripMatrixParams();
    }
  }

  // connectMatrix(): resolved if already connected; hands back an in-flight
  // return-exchange if one is running; otherwise starts the full-page SSO
  // bounce back to the current view + ?mx_sso=1.
  async function connectMatrix() {
    if (ctx.matrix) return ctx.matrix;
    if (matrixExchange) return matrixExchange;
    let provider = MX_SSO_PROVIDER;
    try {
      const r = await fetch(matrixBase() + "/_matrix/client/v3/login", { cache: "no-store" });
      if (r.ok) {
        const j = await r.json();
        const sso = (j.flows || []).find((f) => f.type === "m.login.sso");
        const idp = sso && sso.identity_providers && sso.identity_providers[0];
        if (idp && idp.id) provider = idp.id;
      }
    } catch (_) { /* fall back to the configured provider */ }
    const back = new URL(location.href);
    back.searchParams.set("mx_sso", "1"); // hash (current view) is preserved
    const url = matrixBase() + "/_matrix/client/v3/login/sso/redirect/" +
      encodeURIComponent(provider) + "?redirectUrl=" + encodeURIComponent(back.toString());
    window.location.assign(url);
    return new Promise(() => {}); // page unloads — never resolves in this context
  }

  // Arriving from the identity provider (?from=auth: the launch URL of the
  // community application) means the member has just signed in there. Carry
  // that into the app right away — one silent SSO bounce — so the shell knows
  // who they are without them having to open Chat and press Connect.
  (function adoptSignIn() {
    const u = new URL(location.href);
    if (u.searchParams.get("from") !== "auth") return;
    u.searchParams.delete("from");
    history.replaceState(null, "", u.pathname + u.search + u.hash);
    if (ctx.matrix || u.searchParams.has("loginToken")) return;
    let tried = false;
    try { tried = sessionStorage.getItem("ls_adopt") === "1"; sessionStorage.setItem("ls_adopt", "1"); } catch (_) { tried = true; }
    if (!tried) connectMatrix();
  })();

  /* ---- panel mount / unmount ------------------------------------------------ */
  function panelParts(name) {
    const view = $(`.view[data-view="${name}"]`);
    return { view, root: view && $("[data-panel-root]", view) };
  }

  function panelFallback(root, view, kind) {
    if (!root) return;
    if (kind === "loading") {
      root.innerHTML =
        `<div class="panel-fallback glass" data-panel-fallback><span class="spinner" aria-hidden="true"></span></div>`;
      return;
    }
    const wrap = document.createElement("div");
    wrap.className = "panel-fallback glass";
    wrap.setAttribute("data-panel-fallback", "");
    const h = document.createElement("h2");
    h.className = "panel-fallback-title"; h.textContent = t("panel.error_title");
    const p = document.createElement("p");
    p.className = "panel-fallback-body ls-muted"; p.textContent = t("panel.error_body");
    const a = document.createElement("a");
    a.className = "ls-btn ls-btn--brand";
    a.href = (view && view.dataset.open) || LS.urls.app || "#";
    a.target = "_blank"; a.rel = "noopener";
    a.innerHTML = `<span></span><svg class="ico ico-sm" aria-hidden="true"><use href="#i-external"/></svg>`;
    a.firstChild.textContent = t("panel.open_full");
    wrap.append(h, p, a);
    root.replaceChildren(wrap);
  }

  async function mountPanel(name) {
    const modPath = PANEL_MODULES[name];
    if (!modPath) return;
    const { view, root } = panelParts(name);
    if (!root) return;
    const seq = (panelSeq[name] = (panelSeq[name] || 0) + 1);
    panelFallback(root, view, "loading");
    try {
      const mod = panelModules[name] || (panelModules[name] = await import(modPath));
      if (panelSeq[name] !== seq || currentView !== name) return; // navigated away mid-import
      root.replaceChildren(); // drop the loading fallback before the panel renders
      if (typeof mod.mount === "function") await mod.mount(root, ctx);
      if (panelSeq[name] !== seq) return; // guard again across the mount await
      if (view) view.dataset.panelState = "ready";
    } catch (err) {
      console.error("Panel failed to load:", name, err);
      if (panelSeq[name] === seq) {
        panelFallback(root, view, "error");
        if (view) view.dataset.panelState = "error";
      }
    }
  }

  function unmountPanel(name) {
    const mod = panelModules[name];
    const { view, root } = panelParts(name);
    panelSeq[name] = (panelSeq[name] || 0) + 1; // invalidate any in-flight mount
    if (mod && typeof mod.unmount === "function" && root) {
      try { mod.unmount(root); } catch (e) { console.error("panel unmount error", name, e); }
    }
    if (root) root.replaceChildren();
    if (view) view.dataset.panelState = "";
  }

  /* ---- expand chrome -------------------------------------------------------- */
  // Header "Expand ⤢" button: prefer the panel's own expand(ctx); else open the
  // full app (view's data-open) in a new tab.
  function expandActivePanel(name) {
    const { view } = panelParts(name);
    const mod = panelModules[name];
    if (mod && typeof mod.expand === "function") {
      try { mod.expand(ctx); return; } catch (e) { console.error("panel expand error", name, e); }
    }
    if (view && view.dataset.open) onExpand(view.dataset.open);
  }

  function onExpand(target) {
    if (!target) return;
    if (typeof target === "object") {
      if (target.fullbleed || target.overlay) { openOverlay(target.url, target.title); return; }
      target = target.url;
    }
    if (typeof target !== "string" || !target) return;
    if (/^https?:\/\//i.test(target)) { window.open(target, "_blank", "noopener"); return; }
    if (/^#\//.test(target)) { location.hash = target; return; }
    if (VIEWS.includes(target)) { location.hash = "#/" + target; return; }
    window.open(target, "_blank", "noopener");
  }

  /* full-bleed overlay iframe (optional same-hub fullscreen for a panel) */
  const overlay = $("#expandOverlay");
  const overlayFrame = $("#overlayFrame");
  const overlayTitle = $("#overlayTitle");
  const overlayNewtab = $("#overlayNewtab");
  let overlayLastFocus = null;

  function openOverlay(url, title) {
    if (!overlay || !url) { if (url) window.open(url, "_blank", "noopener"); return; }
    overlayLastFocus = document.activeElement;
    if (overlayTitle) overlayTitle.textContent = title || LS.brand;
    if (overlayNewtab) overlayNewtab.href = url;
    overlayFrame.replaceChildren();
    const f = document.createElement("iframe");
    f.src = url;
    f.title = title || LS.brand;
    f.allow = "autoplay; fullscreen; picture-in-picture; camera; microphone; clipboard-write";
    f.referrerPolicy = "origin";
    f.setAttribute("allowfullscreen", "");
    overlayFrame.appendChild(f);
    overlay.hidden = false;
    document.body.classList.add("ls-overlay-open");
    const close = $("#overlayClose");
    if (close) close.focus();
  }
  function closeOverlay() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true;
    overlayFrame.replaceChildren();
    document.body.classList.remove("ls-overlay-open");
    if (overlayLastFocus && overlayLastFocus.focus) overlayLastFocus.focus();
  }
  { const c = $("#overlayClose"); if (c) c.addEventListener("click", closeOverlay); }

  function wireExpandButtons() {
    $$("[data-expand]").forEach((btn) => {
      const view = btn.closest(".view");
      if (view) btn.addEventListener("click", () => expandActivePanel(view.dataset.view));
    });
  }

  /* =========================================================================
     LIVE status — polls OwnCast /api/status; drives the home hero, the rail
     dots and the Live view badge. Backs off politely when the tab is hidden
     or the endpoint is unreachable (CORS / offline).
     ========================================================================= */
  const POLL_MS = 30_000;
  const POLL_MS_ERR = 90_000;
  let liveOnline = null; // null = unknown yet
  let liveTimer = 0;

  function setLiveUI(online, status) {
    const card = $("#liveCard");
    const pill = $("#livePill");
    const viewers = $("#liveViewers");
    const title = $("#liveTitle");
    const watch = $("#liveWatchBtn");
    const offline = $("#liveOffline");
    const stage = $("#liveStage");

    $$("[data-live-dot]").forEach((d) => { d.hidden = !online; });
    $$("[data-live-pill]").forEach((p) => { p.hidden = !online; });

    if (!card) return;
    card.classList.toggle("is-live", !!online);
    if (pill) pill.hidden = !online;
    if (watch) watch.hidden = !online;
    if (offline) offline.style.display = online ? "none" : "";

    if (online) {
      if (title) title.textContent = (status && status.streamTitle) ? status.streamTitle : t("live.now");
      if (viewers) {
        const n = status && typeof status.viewerCount === "number" ? status.viewerCount : null;
        viewers.hidden = n === null;
        if (n !== null) viewers.textContent = `${n} ${t("live.viewers")}`;
      }
      // Mount the OwnCast embedded player in the hero (only while live).
      if (stage && !$("iframe", stage)) {
        const f = document.createElement("iframe");
        f.src = LS.urls.live.replace(/\/$/, "") + "/embed/video";
        f.title = t("live.now");
        f.allow = "autoplay; fullscreen; picture-in-picture";
        f.setAttribute("allowfullscreen", "");
        stage.appendChild(f);
      }
    } else {
      if (title) title.textContent = "";
      if (viewers) viewers.hidden = true;
      const f = stage && $("iframe", stage);
      if (f) f.remove();
    }
  }

  async function pollLive() {
    clearTimeout(liveTimer);
    let delay = POLL_MS;
    if (document.hidden) {
      liveTimer = setTimeout(pollLive, POLL_MS);
      return;
    }
    try {
      const base = (LS.urls.live || "").replace(/\/$/, "");
      const res = await fetch(base + "/api/status", { mode: "cors", cache: "no-store" });
      if (!res.ok) throw new Error("status " + res.status);
      const status = await res.json();
      const online = !!status.online;
      if (online !== liveOnline) { liveOnline = online; setLiveUI(online, status); }
      else if (online) setLiveUI(online, status); // refresh title/viewers
    } catch {
      if (liveOnline !== false) { liveOnline = false; setLiveUI(false, null); }
      delay = POLL_MS_ERR;
    }
    liveTimer = setTimeout(pollLive, delay);
  }
  if (FEAT_LIVE) document.addEventListener("visibilitychange", () => { if (!document.hidden) pollLive(); });

  /* =========================================================================
     "What's happening" — the latest messages of the community room, read with
     the member's own Matrix session. No session / no room / nothing to show
     => the section stays hidden. Never invents activity.
     ========================================================================= */
  const ACTIVITY_MAX = 4;
  let activitySeq = 0;
  const relFmt = (() => {
    try { return new Intl.RelativeTimeFormat(lang, { numeric: "auto", style: "short" }); }
    catch (_) { return null; }
  })();
  function relTime(ts) {
    const s = Math.round((ts - Date.now()) / 1000);
    const a = Math.abs(s);
    if (!relFmt) return new Date(ts).toLocaleDateString(lang);
    if (a < 60) return relFmt.format(0, "minute");
    if (a < 3600) return relFmt.format(Math.round(s / 60), "minute");
    if (a < 86400) return relFmt.format(Math.round(s / 3600), "hour");
    if (a < 7 * 86400) return relFmt.format(Math.round(s / 86400), "day");
    return new Date(ts).toLocaleDateString(lang, { month: "short", day: "numeric" });
  }

  async function loadActivity() {
    const sec = $("#activitySection");
    const box = $("#activity");
    if (!sec || !box) return;
    const seq = ++activitySeq;
    const m = ctx.matrix;
    if (!m || !m.room) { sec.hidden = true; box.replaceChildren(); return; }
    try {
      const filter = encodeURIComponent(JSON.stringify({ types: ["m.room.message"], lazy_load_members: true }));
      const res = await fetch(
        `${m.baseUrl}/_matrix/client/v3/rooms/${encodeURIComponent(m.room)}/messages?dir=b&limit=20&filter=${filter}`,
        { headers: { Authorization: "Bearer " + m.token }, cache: "no-store" });
      if (seq !== activitySeq) return;
      if (await isAuthFailure(res)) { clearMatrixSession(); return; }
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (seq !== activitySeq) return;
      const names = new Map();
      (data.state || []).forEach((ev) => {
        if (ev.type === "m.room.member" && ev.content && ev.content.displayname) names.set(ev.state_key, ev.content.displayname);
      });
      const msgs = (data.chunk || []).filter((ev) =>
        ev.type === "m.room.message" && ev.content && typeof ev.content.body === "string" && ev.content.body.trim() &&
        !(ev.content["m.relates_to"] && ev.content["m.relates_to"].rel_type === "m.replace")
      ).slice(0, ACTIVITY_MAX);
      if (!msgs.length) { sec.hidden = true; box.replaceChildren(); return; }
      const rows = msgs.map((ev, i) => {
        const who = names.get(ev.sender) || mxLocalpart(ev.sender);
        const row = document.createElement("a");
        row.className = "activity-item is-in";
        row.href = "#/chat";
        row.style.animationDelay = `${i * 70}ms`;
        row.innerHTML =
          `<span class="activity-dot" aria-hidden="true"></span>` +
          `<span class="activity-text"><b class="activity-who"></b> <span class="activity-body"></span></span>` +
          `<time class="activity-time"></time>`;
        $(".activity-dot", row).textContent = (who[0] || "?").toUpperCase();
        $(".activity-who", row).textContent = who;
        $(".activity-body", row).textContent = ev.content.body.replace(/\s+/g, " ").trim();
        const ts = ev.origin_server_ts || Date.now();
        const time = $(".activity-time", row);
        time.dateTime = new Date(ts).toISOString();
        time.textContent = relTime(ts);
        return row;
      });
      box.replaceChildren(...rows);
      sec.hidden = false;
    } catch (err) {
      if (seq !== activitySeq) return;
      console.warn("Community activity unavailable:", err && err.message);
      sec.hidden = true;
      box.replaceChildren();
    }
  }

  /* =========================================================================
     Install — beforeinstallprompt on Chromium; Add-to-Home-Screen sheet on iOS.
     ========================================================================= */
  const installBtn = $("#installBtn");
  const iosSheet = $("#iosSheet");
  const iosBackdrop = $("#iosBackdrop");
  let deferredPrompt = null;

  const isStandalone = () =>
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOS = () =>
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn && !isStandalone()) installBtn.hidden = false;
    updateAccountUI();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (installBtn) installBtn.hidden = true;
    updateAccountUI();
    toast(t("install.done"));
  });

  function openIosSheet(open) {
    if (!iosSheet) return;
    iosSheet.hidden = !open;
    iosBackdrop.hidden = !open;
    if (open) $("#iosSheetClose").focus();
    else installBtn && installBtn.focus();
  }

  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch { /* dismissed */ }
        deferredPrompt = null;
        installBtn.hidden = true;
      } else if (isIOS()) {
        openIosSheet(true);
      }
    });
    // iOS never fires beforeinstallprompt — surface the hint button ourselves.
    if (isIOS() && !isStandalone()) installBtn.hidden = false;
  }
  $("#iosSheetClose") && $("#iosSheetClose").addEventListener("click", () => openIosSheet(false));
  iosBackdrop && iosBackdrop.addEventListener("click", () => openIosSheet(false));

  /* =========================================================================
     Search palette — fuzzy-ish filter over destinations + actions.
     ========================================================================= */
  const palette = $("#palette");
  const paletteBackdrop = $("#paletteBackdrop");
  const paletteInput = $("#paletteInput");
  const paletteResults = $("#paletteResults");
  let hlIndex = 0;
  let lastFocus = null;

  function searchIndex() {
    const items = VIEWS.map((v) => ({
      label: t("nav." + v), icon: "i-" + (v === "home" ? "home" : v),
      hint: t("search.hint_view"), go: () => { location.hash = "#/" + v; }
    }));
    if (ctx.user) items.push({ label: t("account.sign_out"), icon: "i-logout", hint: "", go: signOut });
    else items.push({ label: t("account.sign_in"), icon: "i-user", hint: "", go: () => location.assign(signInUrl()) });
    if (!installBtn.hidden) {
      items.push({ label: t("search.install"), icon: "i-install", hint: "", go: () => installBtn.click() });
    }
    return items;
  }

  function renderResults(q) {
    const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    const query = norm(q.trim());
    const hits = searchIndex().filter((it) => !query || norm(it.label).includes(query));
    paletteResults.innerHTML = "";
    hlIndex = 0;
    if (!hits.length) {
      const li = document.createElement("li");
      li.className = "palette-empty";
      li.textContent = t("search.empty");
      paletteResults.appendChild(li);
      return;
    }
    hits.forEach((it, i) => {
      const li = document.createElement("li");
      li.className = "palette-item" + (i === 0 ? " is-hl" : "");
      li.setAttribute("role", "option");
      li.innerHTML =
        `<svg class="ico" aria-hidden="true"><use href="#${it.icon}"/></svg>` +
        `<span class="palette-item-label"></span><span class="palette-item-hint"></span>`;
      $(".palette-item-label", li).textContent = it.label;
      $(".palette-item-hint", li).textContent = it.hint;
      li.addEventListener("click", () => { closePalette(); it.go(); });
      li.addEventListener("mousemove", () => setHighlight(i));
      paletteResults.appendChild(li);
    });
  }

  function setHighlight(i) {
    const items = $$(".palette-item", paletteResults);
    if (!items.length) return;
    hlIndex = Math.max(0, Math.min(i, items.length - 1));
    items.forEach((el, j) => el.classList.toggle("is-hl", j === hlIndex));
    items[hlIndex].scrollIntoView({ block: "nearest" });
  }

  function openPalette() {
    lastFocus = document.activeElement;
    palette.hidden = false;
    paletteBackdrop.hidden = false;
    paletteInput.value = "";
    renderResults("");
    paletteInput.focus();
  }
  function closePalette() {
    palette.hidden = true;
    paletteBackdrop.hidden = true;
    if (lastFocus) lastFocus.focus();
  }

  $("#searchOpen").addEventListener("click", openPalette);
  $("#paletteClose").addEventListener("click", closePalette);
  paletteBackdrop.addEventListener("click", closePalette);
  paletteInput.addEventListener("input", () => renderResults(paletteInput.value));
  paletteInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setHighlight(hlIndex + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHighlight(hlIndex - 1); }
    else if (e.key === "Enter") {
      const items = $$(".palette-item", paletteResults);
      if (items[hlIndex]) items[hlIndex].click();
    }
  });

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.hidden ? openPalette() : closePalette(); }
    else if (e.key === "/" && palette.hidden && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
    else if (e.key === "Escape") {
      if (acctMenu && !acctMenu.hidden) closeAccountMenu(true);
      if (overlay && !overlay.hidden) closeOverlay();
      if (!palette.hidden) closePalette();
      if (iosSheet && !iosSheet.hidden) openIosSheet(false);
    }
  });

  /* =========================================================================
     Account menu — who is signed in (from the Matrix session), Sign in /
     Sign out, and Install on narrow screens. Keyboard: Enter/Space/ArrowDown
     open, arrows move, Esc closes; outside click closes.
     ========================================================================= */
  const acctBtn = $("#accountBtn");
  const acctMenu = $("#accountMenu");

  function updateAccountUI() {
    if (!acctMenu) return;
    const u = ctx.user;
    const who = $("#accountWho");
    const handle = $("#accountHandle");
    const initial = $("#accountInitial");
    const signIn = $("#accountSignIn");
    const signOutBtn = $("#accountSignOut");
    const install = $("#accountInstall");
    if (who) who.hidden = !u;
    if (handle) { handle.textContent = u ? "@" + u.displayName : ""; handle.title = u ? u.id : ""; }
    if (signIn) { signIn.hidden = !!u; signIn.href = signInUrl(); }
    if (signOutBtn) signOutBtn.hidden = !u;
    if (install) install.hidden = !installBtn || installBtn.hidden;
    if (acctBtn) {
      acctBtn.classList.toggle("has-initial", !!u);
      if (initial) { initial.hidden = !u; initial.textContent = u ? (u.displayName[0] || "?").toUpperCase() : ""; }
      acctBtn.setAttribute("aria-label", u ? `${t("topbar.account")}: @${u.displayName}` : t("topbar.account"));
    }
  }

  const acctItems = () => $$(".acct-item", acctMenu).filter((el) => !el.hidden && el.getClientRects().length);

  function openAccountMenu(focusFirst) {
    if (!acctMenu) return;
    updateAccountUI();
    acctMenu.hidden = false;
    acctBtn.setAttribute("aria-expanded", "true");
    if (focusFirst) { const first = acctItems()[0]; if (first) first.focus(); }
  }
  function closeAccountMenu(restoreFocus) {
    if (!acctMenu || acctMenu.hidden) return;
    acctMenu.hidden = true;
    acctBtn.setAttribute("aria-expanded", "false");
    if (restoreFocus) acctBtn.focus();
  }

  if (acctBtn && acctMenu) {
    // detail === 0 => keyboard-activated click: move focus into the menu
    acctBtn.addEventListener("click", (e) => {
      if (acctMenu.hidden) openAccountMenu(e.detail === 0); else closeAccountMenu(false);
    });
    acctBtn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        openAccountMenu(false);
        const items = acctItems();
        const it = e.key === "ArrowUp" ? items[items.length - 1] : items[0];
        if (it) it.focus();
      }
    });
    acctMenu.addEventListener("keydown", (e) => {
      const items = acctItems();
      const i = items.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); (items[(i + 1) % items.length] || items[0]).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (items[(i - 1 + items.length) % items.length] || items[0]).focus(); }
      else if (e.key === "Home") { e.preventDefault(); if (items[0]) items[0].focus(); }
      else if (e.key === "End") { e.preventDefault(); if (items.length) items[items.length - 1].focus(); }
      else if (e.key === "Tab") closeAccountMenu(false);
    });
    document.addEventListener("pointerdown", (e) => {
      if (!acctMenu.hidden && !e.target.closest(".acct")) closeAccountMenu(false);
    });
    const so = $("#accountSignOut");
    if (so) so.addEventListener("click", signOut);
    const inst = $("#accountInstall");
    if (inst) inst.addEventListener("click", () => { closeAccountMenu(false); if (installBtn) installBtn.click(); });
  }

  // Sign out is one action for the whole community account: end this shell's
  // Matrix device session, the classroom session, the web chat client's
  // session (it lives on its own origin, so the browser hops through its
  // sign-out page) and finally the identity-provider session.
  let signingOut = false;
  const timed = (url, opts, ms) => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), ms);
    return fetch(url, Object.assign({ signal: ac.signal }, opts))
      .catch(() => null).then((r) => { clearTimeout(timer); return r; });
  };
  async function signOut() {
    if (signingOut) return;
    signingOut = true;
    const btn = $("#accountSignOut");
    if (btn) { btn.disabled = true; const l = $("span", btn); if (l) l.textContent = t("account.signing_out"); }
    try { sessionStorage.removeItem("ls_adopt"); } catch (_) { /* unavailable */ }
    const s = loadMatrixSession();
    const jobs = [];
    if (s) {
      jobs.push(timed(matrixBase() + "/_matrix/client/v3/logout", {
        method: "POST",
        headers: { Authorization: "Bearer " + s.access_token, "Content-Type": "application/json" },
        body: "{}",
      }, 6000));
    }
    await Promise.all(jobs);
    try { localStorage.removeItem(MX_KEY); } catch (_) { /* private mode */ }
    // Hop chain: classroom -> web chat -> identity provider. Each hop ends its
    // own session and follows ?next= (only within this community's domain).
    const viaChat = svcBase("chat") + "/public/signout.html?next=" + encodeURIComponent(signOutUrl());
    location.assign(svcBase("learn") + "/api/method/lms.ls_signout.run?next=" + encodeURIComponent(viaChat));
  }

  /* =========================================================================
     Toast + bell + connectivity
     ========================================================================= */
  const toastEl = $("#toast");
  let toastTimer = 0;
  function toast(msg, ms = 3200) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
  }
  $("#bellBtn").addEventListener("click", () => toast(t("bell.empty")));
  window.addEventListener("offline", () => toast(t("net.offline"), 5000));
  window.addEventListener("online", () => toast(t("net.online")));

  /* =========================================================================
     Service worker (PWA offline shell — /app/sw.js from the PWA build)
     ========================================================================= */
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/app/sw.js").catch(() => { /* sw optional */ });
    });
  }

  /* =========================================================================
     Boot
     ========================================================================= */
  applyI18n();
  // Complete any SSO bounce (sets ctx.matrix) BEFORE the first route()/mount.
  handleMatrixReturn();
  wireExpandButtons();
  // Platform-correct shortcut hint in the search box
  const kbd = $(".searchbox-kbd");
  if (kbd && !/mac|iphone|ipad|ipod/i.test(navigator.platform || "")) kbd.textContent = "Ctrl K";
  updateGreeting();
  updateAccountUI();
  if (!LS.poweredBy) {
    const pb = $("#poweredBy");
    if (pb) pb.hidden = true;
  }
  // PWA shortcut deep links (/app/?go=chat …): normally the service worker
  // redirects these to the sibling subdomain; on a first run (no SW yet)
  // fall back to the matching in-shell view so the shortcut still lands.
  const go = new URLSearchParams(location.search).get("go");
  if (go && VIEWS.includes(go) && !location.hash) location.hash = "#/" + go;
  route();
  if (FEAT_LIVE) pollLive();
})();
