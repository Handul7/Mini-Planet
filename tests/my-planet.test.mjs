// Checks on what this planet itself says: its residents, services and stories. Everything else in
// tests/ holds for any planet. Making your own? Delete this file (docs/make-it-yours.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { signatureForAgent } from '../src/agent-signatures.js';
import { localize } from '../src/lang.js';
import { serviceDetails } from '../src/service-catalog.js';
import { STORY_PLACES } from '../src/world/planet-plan.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const json = (name) => localize(JSON.parse(read(`config/${name}.json`)), 'ko');
const { agents } = json('agents'), config = json('services'), stories = json('stories');

test('catalog leads to five public repositories with honest launch states', () => {
  const services = Object.values(config.services);
  assert.equal(services.length, 5);
  assert.equal(new Set(services.map(item => item.repository)).size, 5);
  const repos = services.map(item => new URL(item.repository).pathname.split('/').at(-1)).sort();
  assert.deepEqual(repos, ['KYOBODTPROFILE', 'TeamJ', 'hermes-local-lab', 'mini-planet', 'kyoboai'].sort());
  for (const service of services) {
    assert.equal(new URL(service.repository).hostname, 'github.com');
    assert.equal(new URL(service.repository).pathname.split('/')[1], 'Handul7');
    assert.ok(service.features.length >= 2 && service.features.length <= 4);
    assert.equal(service.embed, false);
    assert.ok(serviceDetails(service).repository);
  }
  assert.deepEqual(services.filter(item => serviceDetails(item).url).map(item => item.name), ['교보 뉴스브리핑', 'Hermes Local Lab']);
  assert.equal(serviceDetails(config.services.rodi).status, 'current');
  assert.equal(serviceDetails(config.services.anne).status, 'source');
  assert.equal(serviceDetails(config.services.yul).status, 'prototype');
  assert.match(config.services.yul.note, /실제 운전 추적/);
});

test('setting-book canon is represented by config and renderer contracts', () => {
  const expected = {
    rodi: ['#1F2A44', 'person', 'companion-conductor', 'harmonic-fork'],
    jarvis: ['#4F6F8F', 'automaton', 'clockwork-steward', 'chronicle-dial'],
    yul: ['#1C4F5A', 'person', 'resonance-listener', 'resonance-fork'],
    ludwig: ['#737D91', 'person', 'moonlight-scholar', 'crescent-archive'],
    anne: ['#8FAF8F', 'person', 'forest-atelier', 'flower-atelier'],
    argos: ['#4B3F72', 'star-warden', 'star-warden-observer', 'owl-observatory'],
  };

  for (const agent of agents) {
    const [color, character, style, signatureId] = expected[agent.key];
    assert.equal(agent.color, color);
    assert.equal(agent.character, character);
    assert.equal(agent.visual.style, style);
    assert.equal(signatureForAgent(agent)?.id, signatureId);
  }
  assert.match(agents.find((agent) => agent.key === 'argos').visual.tool, /owl/i);
});

test('every story place has words, every resident has a story, and nothing private slipped in', () => {
  assert.deepEqual(Object.keys(stories).filter((key) => !key.startsWith('_')).sort(), Object.keys(STORY_PLACES).sort());
  assert.match(stories._장미_출처, /^https:\/\//);
  for (const agent of agents) assert.ok(agent.story.length >= 2, agent.key);
  // The private setting book names real-world models and undecided ideas; the public planet does not.
  assert.doesNotMatch(read('config/stories.json') + read('config/agents.json'), /비트겐슈타인|아카네|최애의|J\.A\.R\.V\.I\.S|마블|셜리|벨란트|판옵테스/);
});

test('every text of this planet has its English', () => {
  const NOTES = new Set([...read('scripts/build-site.mjs').match(/const NOTES = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1])), missing = [];
  const look = (value, path) => {
    if (typeof value === 'string') { if (/[가-힣]/.test(value)) missing.push(`${path}: ${value}`); }
    else if (value && typeof value === 'object') for (const [key, part] of Object.entries(value)) if (!/^_|^kor$/.test(key) && !NOTES.has(key)) look(part, `${path}.${key}`);
  };
  for (const name of ['agents', 'services', 'site', 'stories', 'runtime', 'village-board']) look(localize(JSON.parse(read(`config/${name}.json`)), 'en'), name);
  assert.deepEqual(missing, []);
});

test('the start screen says that the agents\' work is a sample', () => assert.match(read('index.html'), /data-site="menu\.agents\.note">[^<]*샘플/));

test('the characters stay with their owner, and the visitor finds who made the planet', () => {
  assert.match(read('LICENSE'), /^MIT License\n/);   // unchanged text, so that GitHub names it
  assert.match(read('LICENSE-CHARACTERS.md'), /CC BY 4\.0[\s\S]*not under the MIT License/);
  const rights = read('LICENSE-CHARACTERS.md');
  for (const { key, kor, name } of agents) { assert.ok(rights.includes(kor) && rights.includes(name), kor); assert.ok(rights.includes(`${key}.py`), key); }
  for (const page of ['index.html', 'en/index.html']) {
    assert.equal(read(page).match(/href="https:\/\/github\.com\/Handul7"/g)?.length, 2, page);   // the foot of the service list and the guide
    assert.match(read(page), /data-site="rights">[^<]*© 2026/);
  }
});
