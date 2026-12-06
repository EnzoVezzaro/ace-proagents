// Keep only the fields PostHog needs to count anonymous pageviews and sessions.
// In particular, discard query parameters, click IDs, and form/free-text data.
const fields = [
  'token', '$session_id', '$window_id', '$device_id', 'distinct_id', '$lib', '$lib_version',
  '$browser', '$browser_version', '$os', '$device_type',
];

export function eventProperties(source, location, productId) {
  const properties = {};
  for (const key of fields) {
    const value = source?.[key];
    if (typeof value === 'string' || typeof value === 'number') properties[key] = value;
  }
  let referrer = '';
  try {
    const url = new URL(source?.$referrer);
    if (['http:', 'https:'].includes(url.protocol)) referrer = url.origin;
  } catch { /* direct visit */ }
  return {
    ...properties,
    '$current_url': location.origin + location.pathname,
    '$host': location.hostname,
    '$pathname': location.pathname,
    '$referrer': referrer || '$direct',
    '$referring_domain': referrer ? new URL(referrer).hostname : '$direct',
    '$process_person_profile': false,
    agentix_project_id: productId,
    ...(new URLSearchParams(location.search).get('agentix_qa') === '1' ? { agentix_qa: true } : {}),
    environment: 'production',
  };
}
