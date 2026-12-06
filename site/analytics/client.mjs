import posthog from 'posthog-js/dist/module.slim.no-external.js';
import { productionHosts, productId } from './config.mjs';
import { eventProperties } from './properties.mjs';

let started = false;
let enabled = false;
const preference = `agentix.analytics.${productId}`;

function initAnalytics() {
  if (started) {
    if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing({ captureEventName: false });
    return;
  }
  posthog.init(__POSTHOG_PROJECT_TOKEN__, {
    api_host: 'https://us.i.posthog.com',
    defaults: '2026-08-30',
    person_profiles: 'never',
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: false,
    capture_dead_clicks: false,
    capture_exceptions: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_web_experiments: true,
    advanced_disable_flags: true,
    persistence: 'sessionStorage',
    cross_subdomain_cookie: false,
    before_send: (event) => {
      if (!enabled || !event || !['$pageview', '$pageleave'].includes(event.event)) return null;
      return { ...event, properties: eventProperties(event.properties, location, productId) };
    },
  });
  started = true;
  if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing({ captureEventName: false });
}

function recordPreference(value) {
  try { localStorage.setItem(preference, value); } catch { /* optional storage */ }
}

function getPreference() {
  try { return localStorage.getItem(preference); } catch { return null; }
}

const choice = document.querySelector('[data-site-analytics]');
if (choice && location.protocol === 'https:' && productionHosts.includes(location.hostname)) {
  const status = choice.querySelector('[data-analytics-status]');
  let viewed = false;
  function apply(allow) {
    enabled = allow;
    try {
      if (allow) {
        initAnalytics();
        if (!viewed) {
          posthog.capture('$pageview');
          viewed = true;
        }
      } else if (started) {
        posthog.opt_out_capturing({ clearPersistence: true });
      }
    } catch { /* optional analytics must not break the site */ }
    status.textContent = allow ? 'Website analytics allowed.' : 'Website analytics off.';
  }
  choice.hidden = false;
  choice.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const allow = button.hasAttribute('data-analytics-accept');
    recordPreference(allow ? 'yes' : 'no');
    apply(allow);
  });
  window.addEventListener('storage', (event) => {
    if (event.key === preference) apply(event.newValue === 'yes');
  });
  const state = getPreference();
  if (state !== null) apply(state === 'yes');
}
