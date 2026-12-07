"""Single sign-out hop for the classroom.

The community app sends the browser through this endpoint on "Sign out", so
the classroom session ends together with the rest of the community account.
A plain GET, because it is reached by top-level navigation from another origin
of the same community; the worst a forged request can do is sign someone out.
"""
from urllib.parse import urlparse

import frappe


def _safe_next(target):
	"""Only follow ?next= to an https host of this same community."""
	if not target:
		return "/"
	try:
		host = (urlparse(target).hostname or "").lower()
		scheme = urlparse(target).scheme
	except Exception:
		return "/"
	base = ".".join((frappe.local.site or "").split(".")[1:]).lower()
	if scheme == "https" and base and (host == base or host.endswith("." + base)):
		return target
	return "/"


@frappe.whitelist(allow_guest=True, methods=["GET"])
def run(next=None):
	frappe.local.login_manager.logout()
	frappe.db.commit()
	frappe.local.response["type"] = "redirect"
	frappe.local.response["location"] = _safe_next(next)
