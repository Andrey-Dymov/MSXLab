import { test } from 'node:test';
import assert from 'node:assert/strict';
import { acceptsRedirectedChannelMode } from '../../src/rom/basic-channel-redirection.mjs';

test('channel redirection accepts matching, random, and output append modes', () => {
  assert.equal(acceptsRedirectedChannelMode(1,1),true);
  assert.equal(acceptsRedirectedChannelMode(2,2),true);
  assert.equal(acceptsRedirectedChannelMode(4,1),true);
  assert.equal(acceptsRedirectedChannelMode(4,2),true);
  assert.equal(acceptsRedirectedChannelMode(8,2),true);
  assert.equal(acceptsRedirectedChannelMode(8,1),false);
  assert.equal(acceptsRedirectedChannelMode(1,2),false);
});
