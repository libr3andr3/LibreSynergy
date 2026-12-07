# LibreSynergy classroom image: Frappe + the LMS app baked in.
# The upstream image has no LMS; fetching it at first boot left the app in the
# container layer, so it vanished on every recreate. Baking it makes the unit
# reproducible: the sites volume holds only data, the image holds all code.
FROM frappe/erpnext:v16
# The LMS frontend build imports socketio_port from common_site_config.json,
# and the LMS depends on the payments app — both must exist before get-app.
# get-app rebuilds only the new apps and rewrites sites/assets/assets.json with
# just their bundles; the upstream index (assets/assets.json) is merged back,
# or every Frappe website page (login included) loses its CSS and JS.
COPY merge_assets.py /tmp/merge_assets.py
RUN cd /home/frappe/frappe-bench \
 && echo '{"socketio_port": 9000}' > sites/common_site_config.json \
 && bench get-app payments https://github.com/frappe/payments \
 && bench get-app lms --branch main https://github.com/frappe/lms \
 && python3 /tmp/merge_assets.py \
 && cp -a sites /home/frappe/sites-seed
# Single sign-out hop used by the community app (see ls_signout.py).
COPY --chown=frappe:root ls_signout.py /home/frappe/frappe-bench/apps/lms/lms/ls_signout.py
COPY --chown=frappe:root entrypoint.sh /home/frappe/ls-entrypoint.sh
ENTRYPOINT ["bash", "/home/frappe/ls-entrypoint.sh"]
