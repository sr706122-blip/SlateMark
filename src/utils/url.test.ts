import test from 'node:test';
import assert from 'node:assert/strict';
import { getHostnameLabel, normalizeEmbedUrl } from './url';

test('normalizeEmbedUrl accepts valid URLs and prepends https when omitted', () => {
  assert.equal(normalizeEmbedUrl('en.wikipedia.org/wiki/Geometry'), 'https://en.wikipedia.org/wiki/Geometry');
  assert.equal(normalizeEmbedUrl('https://example.com/docs'), 'https://example.com/docs');
  assert.equal(normalizeEmbedUrl('http://example.org'), 'http://example.org/');
});

test('normalizeEmbedUrl rejects unsafe or invalid inputs', () => {
  assert.equal(normalizeEmbedUrl(''), null);
  assert.equal(normalizeEmbedUrl('   '), null);
  assert.equal(normalizeEmbedUrl('javascript:alert(1)'), null);
  assert.equal(normalizeEmbedUrl('data:text/html,<h1>Hi</h1>'), null);
  assert.equal(normalizeEmbedUrl('not a url'), null);
  assert.equal(normalizeEmbedUrl('localhost'), null);
});

test('getHostnameLabel returns clean domain without www', () => {
  assert.equal(getHostnameLabel('https://www.example.com/path?a=1'), 'example.com');
  assert.equal(getHostnameLabel('https://en.wikipedia.org/wiki/Canvas'), 'en.wikipedia.org');
});
