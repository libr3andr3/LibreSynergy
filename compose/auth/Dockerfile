# LibreSynergy identity image: authentik + two fixes.
#
# authentik 2025.2 parses the emailed sign-in code as an integer during
# enrollment and compares it with the stored string, so every code that
# starts with 0 is refused ("Code does not match") — one signup in ten.
# The fix pads the submitted code back to the stored length. The build fails
# loudly if the line is no longer there: drop this file (and the build: lines
# in compose/10-auth.yml) when moving to a release that carries the fix.
#
# Second fix: signing in through an application's launch URL
# (/application/launch/<slug>/) ends on "No variant of ChallengeTypes exists"
# after a correct code, because the final redirect challenge is built with
# instance= instead of data= and so fails its own validation.
FROM ghcr.io/goauthentik/server:2025.2.3
USER root
RUN f=/authentik/stages/authenticator_email/stage.py \
 && grep -q 'self.device.verify_token(str(attrs\["code"\]))' "$f" \
 && sed -i 's/self.device.verify_token(str(attrs\["code"\]))/self.device.verify_token(str(attrs["code"]).zfill(len(self.device.token or "")))/' "$f" \
 && python -m py_compile "$f" \
 && g=/authentik/core/views/apps.py \
 && [ "$(grep -c 'RedirectChallenge(' "$g")" = 1 ] \
 && python - "$g" <<'PY'
import re, sys
p = sys.argv[1]; s = open(p).read()
n = re.subn(r"(return RedirectChallenge\(\s*)instance=", r"\1data=", s)
assert n[1] == 1, "RedirectToAppStage no longer matches: drop this fix"
open(p, "w").write(n[0])
PY
RUN python -m py_compile /authentik/core/views/apps.py
USER 1000
