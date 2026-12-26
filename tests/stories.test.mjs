import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { createStoryDialog } from '../src/story-dialog.js';
import { PLACE_STORIES, ROSE_SOURCE, agentStory } from '../src/stories.js';
import { STORY_PLACES } from '../src/world/planet-plan.js';

const ROSE = PLACE_STORIES.rose, ROSE_LINES = ROSE.lines;
import { makePaperRose, makePaperSlab } from '../src/world/paper-assets.js';
import * as THREE from '../vendor/three/build/three.module.min.js';

function storyHarness() {
  const page = { body: { appendChild() {} }, activeElement: null };
  class Element extends EventTarget {
    constructor() { super(); this.attrs = {}; this.isConnected = true; this.open = false; }
    setAttribute(key, value) { this.attrs[key] = value; }
    getAttribute(key) { return this.attrs[key]; }
    focus() { page.activeElement = this; }
    click() { this.dispatchEvent(new Event('click')); }
    showModal() { this.open = true; }
    close() { this.open = false; this.dispatchEvent(new Event('close')); }
    remove() { this.isConnected = false; }
  }
  const opener = new Element(); opener.focus();
  const elements = Object.fromEntries(['blockquote', '.story-pages span', '.story-pages button', '.story-close',
    '.story-badge', 'h2', '.story-cite', 'cite small']
    .map((selector) => [selector, new Element()]));
  const dialog = new Element();
  dialog.querySelector = (selector) => elements[selector];
  page.createElement = () => dialog;
  let opens = 0;
  const story = createStoryDialog({ document: page, onOpen: () => opens++ });
  return { story, page, opener, dialog, elements, opens: () => opens };
}

test('rose story advances three short attributed excerpts and restores focus', () => {
  const h = storyHarness();
  const next = h.elements['.story-pages button'];
  assert.equal(h.story.open(ROSE), true);
  assert.equal(h.story.isOpen(), true);
  assert.equal(h.page.activeElement, next);
  assert.equal(h.elements.blockquote.textContent, ROSE_LINES[0]);
  assert.equal(h.story.open(ROSE), false); assert.equal(h.opens(), 1);
  next.click(); assert.equal(h.elements.blockquote.textContent, ROSE_LINES[1]);
  next.click(); assert.equal(next.getAttribute('aria-label'), '이야기 마치기');
  assert.equal(h.elements.blockquote.textContent, ROSE_LINES[2]);
  next.click(); assert.equal(h.story.isOpen(), false); assert.equal(h.page.activeElement, h.opener);
  h.story.open(ROSE); assert.equal(h.elements['.story-pages span'].textContent, '1 / 3');
  assert.match(ROSE_SOURCE, /^https:\/\//);
});

test('the card takes its heading, source and colour from the story it opens', () => {
  const h = storyHarness();
  assert.equal(h.story.open(), false, 'nothing to tell'); assert.equal(h.story.open({ lines: [] }), false);
  h.story.open(PLACE_STORIES.gate);
  assert.equal(h.elements.h2.textContent, '차원의 문'); assert.equal(h.elements['.story-cite'].textContent, '별의 공명자들');
  assert.equal(h.elements['cite small'].textContent, ''); assert.equal(h.dialog.getAttribute('data-tone'), 'night');
  h.story.close(); h.story.open(ROSE);
  assert.equal(h.elements.h2.textContent, '장미가 남긴 말'); assert.equal(h.dialog.getAttribute('data-tone'), 'rose');
});

test('every story place has words, every resident has a story, and nothing private slipped in', async () => {
  assert.deepEqual(Object.keys(PLACE_STORIES).sort(), Object.keys(STORY_PLACES).sort());
  const { agents } = JSON.parse(await readFile(new URL('../config/agents.json', import.meta.url), 'utf8'));
  const cards = [...Object.values(PLACE_STORIES), ...agents.map(agentStory)];
  for (const { title, badge, cite, lines } of cards) {
    assert.ok(title && badge && cite && lines.length >= 2, title);
    for (const line of lines) assert.ok(line.length <= 100, `${title}: ${line.length}자`);
  }
  // The private setting book names real-world models and undecided ideas; the public planet does not.
  assert.doesNotMatch(JSON.stringify([cards, agents]), /비트겐슈타인|아카네|최애의|J\.A\.R\.V\.I\.S|마블|셜리|벨란트|판옵테스/);
});

test('close and disposal leave no lingering dialog, with a removed opener tolerated', () => {
  const h = storyHarness(); h.story.open(ROSE);
  h.elements['.story-close'].click(); assert.equal(h.story.isOpen(), false);
  h.opener.isConnected = false;
  h.story.open(ROSE); h.story.dispose();
  assert.equal(h.dialog.isConnected, false); assert.equal(h.story.isOpen(), false);
});

test('rose has twelve petals and four thorns, batched into two meshes without extra lights', () => {
  const rose = makePaperRose((color) => new THREE.MeshToonMaterial({ color }), {
    petal: 0xd91f4e, core: 0xa80f38, leaf: 0x63a86b, stem: 0x4e8f56,
  });
  const meshes = [];
  rose.traverse((obj) => { assert.ok(!obj.isLight); if (obj.isMesh) meshes.push(obj); });
  assert.equal(meshes.length, 2);
  assert.equal(rose.userData.roseHead.userData.paperPetals, 12);
  assert.equal(rose.getObjectByName('rose-stem').userData.thorns, 4, 'as in the book');
  let triangles = 0;
  for (const mesh of meshes) {
    assert.equal(mesh.geometry.groups.length, 0);
    assert.equal(mesh.material.vertexColors, true);
    assert.equal(mesh.receiveShadow, false);
    assert.ok([...mesh.geometry.attributes.position.array].every(Number.isFinite));
    triangles += mesh.geometry.attributes.position.count / 3;
  }
  assert.ok(triangles < 900);
  const bounds = new THREE.Box3().setFromObject(rose);
  assert.ok(bounds.min.y >= 0 && bounds.max.y <= 1.36, 'she fits under her glass');
  assert.ok(bounds.max.x - bounds.min.x < 0.9);
  meshes.forEach((mesh) => { mesh.geometry.dispose(); mesh.material.dispose(); });
});

test('folded roofs keep one material batch and their footprint', () => {
  const roof = makePaperSlab((color) => new THREE.MeshToonMaterial({ color }), { width: 2.24, length: 3.74, color: 0x52646b, folds: 3 });
  assert.equal(roof.children.length, 0); assert.equal(roof.geometry.groups.length, 0);
  const c = roof.geometry.attributes.color;
  const levels = Array.from({ length: c.count }, (_, i) => (c.getX(i) + c.getY(i) + c.getZ(i)) / 3);
  assert.ok(Math.max(...levels) - Math.min(...levels) > 0.30);
  roof.geometry.computeBoundingBox();
  assert.ok(Math.abs(roof.geometry.boundingBox.getSize(new THREE.Vector3()).x - 2.24) < 1e-6);
  roof.geometry.dispose(); roof.material.dispose();
});

test('rose interactions reject drag, cancelled pointers, occluded clicks, and gameplay under a modal', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(source, /onActivate: \(\) => openStory\(PLACE_STORIES\.rose\)/);
  assert.match(source, /addEventListener\('pointercancel', \(\) => \{ clickStart = null; \}\)/);
  assert.match(source, /moved > 6 \|\| e.target !== renderer.domElement/);
  assert.match(source, /roseHit && inFront\(roseHit\)/);
  assert.match(source, /const dialogOpen = \(\) => villageBoard\.isOpen\(\) \|\| storyDialog\.isOpen\(\) \|\| !!travellerCard\?\.isOpen\(\);/);
  assert.match(source, /experienceMode === 'explore' && !dialogOpen\(\)/);
});

test('a tap goes to the nearest thing, and scenery counts as one', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  const tap = source.slice(source.indexOf('// The nearest thing takes the tap'), source.indexOf('const clean = cleanPublicText;'));
  assert.match(tap, /\[planet, \.\.\.nature\.solids\(\), \.\.\.visibleNpcs,/);
  assert.equal(tap.match(/intersectObjects\(/g).length, 2, 'one look at everything, one at the story places');
  assert.match(tap, /for \(let object = nearest\?\.object;/);
  assert.match(source, /const occluders = \[\.\.\.nature\.solids\(\),/);
});

test('Escape and a gamepad act on the story in front, not on the card behind it', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  const escapes = source.split('\n').filter((line) => /'escape'/i.test(line) && /(closeVisitorPanels|closeServicePanel|return;)/.test(line) && /key/.test(line));
  assert.ok(escapes.length >= 2);
  escapes.forEach((line) => assert.match(line, /dialogOpen\(\)/, line));

  const h = storyHarness();
  let pad = {}, opened = 0;
  const rest = { connected: true, forward: 0, turn: 0, lookX: 0, lookY: 0, jump: false, interact: false, back: false, greet: false };
  const start = source.indexOf('function pollGamepadInput(');
  const context = vm.createContext({ Math, navigator: {}, readGamepadControls: () => ({ ...rest, ...pad }), storyDialog: h.story,
    dialogOpen: h.story.isOpen, activateNearbyService: () => { opened++; h.story.open(ROSE); }, editMode: false, experienceMode: 'explore',
    gamepadJumpHeld: false, gamepadInteractHeld: false, gamepadBackHeld: false, gamepadGreetHeld: false, travellerCard: { isOpen: () => false }, gamepadSnapshot: null, jumpRequested: false });
  vm.runInContext(source.slice(start, source.indexOf('\n}', start) + 2), context);
  const press = (button) => { pad = { [button]: true }; context.pollGamepadInput(0.016); context.pollGamepadInput(0.016); pad = {}; context.pollGamepadInput(0.016); };
  press('interact');
  assert.equal(opened, 1); assert.equal(h.elements['.story-pages span'].textContent, '1 / 3', 'the press that opens it does not turn the page');
  press('interact'); assert.equal(h.elements['.story-pages span'].textContent, '2 / 3');
  press('jump'); assert.equal(h.elements['.story-pages span'].textContent, '3 / 3');
  press('interact'); assert.equal(h.story.isOpen(), false);
  assert.equal(context.jumpRequested, false); assert.equal(opened, 1);
  press('interact'); press('back'); assert.equal(h.story.isOpen(), false);
});
