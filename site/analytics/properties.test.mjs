import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventProperties } from './properties.mjs';

test('production events retain attribution and omit URLs with input or tracking data', () => {
  const location = new URL('https://product.example/docs?page=local-input#top');
  const filtered = eventProperties({
    token: 'phc_Fixture',
    '$session_id': 'anonymous-session',
    '$referrer': 'https://source.example/other?ref=local-input',
    '$current_url': location.href,
    email: 'not-tracked',
    '$elements': 'not-tracked',
    utm_source: 'not-tracked',
  }, location, 'my-product');
  assert.deepEqual(filtered, {
    token: 'phc_Fixture',
    '$session_id': 'anonymous-session',
    '$current_url': 'https://product.example/docs',
    '$host': 'product.example',
    '$pathname': '/docs',
    '$referrer': 'https://source.example',
    '$referring_domain': 'source.example',
    '$process_person_profile': false,
    agentix_project_id: 'my-product',
    environment: 'production',
  });
});

test('empty referrers are direct visits', () => {
  const location = new URL('https://product.example/');
  const filtered = eventProperties({}, location, 'another-product');
  assert.equal(filtered.$referrer, '$direct');
  assert.equal(filtered.$referring_domain, '$direct');
});

test('a QA visit is labelled without sending any query string', () => {
  const location = new URL('https://product.example/?agentix_qa=1&other=input');
  const filtered = eventProperties({}, location, 'another-product');
  assert.equal(filtered.agentix_qa, true);
  assert.equal(filtered.$current_url, 'https://product.example/');
});
