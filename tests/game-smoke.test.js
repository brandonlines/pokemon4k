"use strict";

const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const source = fs.readFileSync(path.join(root, "game.js"), "utf8");

test("game script parses", () => {
  assert.doesNotThrow(() => new vm.Script(source));
});

test("every queried id exists in the page", () => {
  const ids = [...source.matchAll(/\$\("#([a-z0-9-]+)"\)/g)].map((match) => match[1]);
  assert.ok(ids.length > 35, "expected the UI contract to include exploration and capture controls");
  for (const id of new Set(ids)) {
    assert.match(html, new RegExp(`id=["']${id}["']`), `missing #${id}`);
  }
});

test("campaign data defines ten escalating, positioned wild entities", () => {
  const dataOnly = `${source.slice(0, source.indexOf("const $ ="))}\nthis.campaign = { bosses, forms, defaultState, xpNeeded, formForLevel, progressionForCaught };`;
  const context = {};
  vm.runInNewContext(dataOnly, context);
  const { bosses, forms, defaultState } = context.campaign;

  assert.equal(bosses.length, 10);
  assert.equal(forms.length, 4);
  assert.equal(bosses.at(-1).name, "Liger");
  assert.deepEqual(Array.from(defaultState.caught), []);
  assert.equal(defaultState.orbs, 6);
  assert.equal(defaultState.version, 3);
  assert.equal(defaultState.level, 1);
  assert.equal(defaultState.xp, 0);
  assert.match(source, /const obstacles = \[/);
  assert.match(source, /const zones = \[/);
  for (let index = 0; index < bosses.length; index += 1) {
    assert.equal(typeof bosses[index].x, "number");
    assert.equal(typeof bosses[index].y, "number");
    assert.ok(bosses[index].xp > 0);
    assert.ok(bosses[index].level > 0);
    assert.equal(typeof bosses[index].shape, "string");
    if (index > 0) {
      assert.ok(bosses[index].hp > bosses[index - 1].hp, `${bosses[index].name} should have more integrity`);
      assert.ok(bosses[index].attack > bosses[index - 1].attack, `${bosses[index].name} should hit harder`);
    }
  }
  assert.equal(new Set(bosses.map((boss) => boss.shape)).size, bosses.length);
});

test("level curve and form milestones produce meaningful progression", () => {
  const dataOnly = `${source.slice(0, source.indexOf("const $ ="))}\nthis.campaign = { bosses, xpNeeded, formForLevel, progressionForCaught, totalEarnedXp };`;
  const context = {};
  vm.runInNewContext(dataOnly, context);
  const { bosses, xpNeeded, formForLevel, progressionForCaught, totalEarnedXp } = context.campaign;

  assert.equal(xpNeeded(1), 100);
  assert.ok(xpNeeded(8) > xpNeeded(2));
  assert.equal(formForLevel(3), 1);
  assert.equal(formForLevel(4), 2);
  assert.equal(formForLevel(7), 3);
  assert.equal(formForLevel(10), 4);
  const afterTwoCatches = progressionForCaught([bosses[0].name, bosses[1].name]);
  assert.equal(afterTwoCatches.level, 2);
  assert.equal(afterTwoCatches.xp, 90);
  assert.equal(totalEarnedXp(afterTwoCatches.level, afterTwoCatches.xp), bosses[0].xp + bosses[1].xp);
});

test("exploration and catching loops are wired", () => {
  assert.match(source, /requestAnimationFrame\(loop\)/);
  assert.match(source, /function canMoveTo/);
  assert.match(source, /function beginEncounter/);
  assert.match(source, /function attemptCatch/);
  assert.match(source, /function captureBoss/);
  assert.match(source, /function grantXp/);
  assert.match(source, /function drawEntityShape/);
  assert.match(html, /data-action="catch"/);
  assert.match(html, /data-move="up"/);
  assert.match(html, /id="xp-bar"/);
  assert.match(html, /id="foe-portrait"/);
});
