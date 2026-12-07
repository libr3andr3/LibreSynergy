# LibreSynergy classroom image: Frappe + the LMS app baked in.
# The upstream image has no LMS; fetching it at first boot left the app in the
# container layer, so it vanished on every recreate. Baking it makes the unit
# reproducible: the sites volume holds only data, the image holds all code.
FROM frappe/erpnext:v16
# The LMS frontend build imports socketio_port from common_site_config.json,
# and the LMS depends on the payments app — both must exist before get-app.
RUN cd /home/frappe/frappe-bench \
 && echo '{"socketio_port": 9000}' > sites/common_site_config.json \
 && bench get-app payments https://github.com/frappe/payments \
 && bench get-app lms --branch main https://github.com/frappe/lms \
 && cp -a sites /home/frappe/sites-seed
COPY --chown=frappe:root entrypoint.sh /home/frappe/ls-entrypoint.sh
ENTRYPOINT ["bash", "/home/frappe/ls-entrypoint.sh"]
