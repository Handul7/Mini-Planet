import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import './paper-fixture.mjs';
import { paperModelNames } from '../src/world/paper-models.js';
import { AGENT_SIGNATURES, auditSignatureRoster, signatureForAgent } from '../src/agent-signatures.js';

const agentsConfig = JSON.parse(await readFile(new URL('../config/agents.json', import.meta.url), 'utf8'));

test('every resident has a look of their own, and there is a figure and a home for each look', () => {
  const audit = auditSignatureRoster(agentsConfig.agents, agentsConfig.agents.length);
  assert.deepEqual(audit.gaps, []);
  assert.equal(audit.status, 'ready');
  assert.equal(audit.score, 100);
  for (const { model } of Object.values(AGENT_SIGNATURES)) {
    assert.ok(paperModelNames().includes(model), `${model} has a figure`);
    assert.ok(paperModelNames().includes(`home-${model}`), `${model} has a home`);
  }
  assert.equal(new Set(Object.values(AGENT_SIGNATURES).map((item) => item.id)).size, 6);
});

test('unknown visual styles fail closed', () => {
  assert.equal(signatureForAgent({ visual: { style: 'not-registered' } }), null);
  const audit = auditSignatureRoster([{
    key: 'unknown',
    visual: { style: 'not-registered', silhouette: 'x', tool: 'y', motif: 'z' },
    resultSpace: { name: 'test' },
  }], 1);
  assert.equal(audit.status, 'review');
  assert.ok(audit.gaps.some((gap) => gap.includes('미등록')));
});

test('a resident needs no look of their own', () => {
  const plain = { key: 'rodi', visual: { style: 'villager', figure: 'girl', outfit: 'pilot' } };
  assert.equal(signatureForAgent(plain), null);
  assert.deepEqual(auditSignatureRoster([plain, { ...plain, key: 'anne' }], 2).gaps, []);
});
