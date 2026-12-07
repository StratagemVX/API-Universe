import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_MODULES,
  ALL_LEVELS,
  CAPSTONE_PROJECTS,
  ENCYCLOPEDIA_ENTRIES,
  GLOSSARY_TERMS,
  getAllExercises,
  searchCurriculum,
} from './index.js';

test('Curriculum contains at least 120 modules across 12 levels', () => {
  assert.equal(ALL_LEVELS.length, 12);
  assert.ok(ALL_MODULES.length >= 120, `Expected >= 120 modules, got ${ALL_MODULES.length}`);
  const ids = new Set(ALL_MODULES.map((m) => m.id));
  const slugs = new Set(ALL_MODULES.map((m) => m.slug));
  assert.equal(ids.size, ALL_MODULES.length, 'Module IDs must be unique');
  assert.equal(slugs.size, ALL_MODULES.length, 'Module slugs must be unique');
});

test('Curriculum contains at least 240 unique practical exercises', () => {
  const exercises = getAllExercises();
  assert.ok(exercises.length >= 240, `Expected >= 240 exercises, got ${exercises.length}`);
  const exIds = new Set(exercises.map((e) => e.id));
  assert.equal(exIds.size, exercises.length, 'Exercise IDs must be unique');
  for (const mod of ALL_MODULES) {
    assert.ok(mod.exercises.length >= 2, `Module ${mod.id} must have at least 2 exercises`);
    assert.ok(mod.problemStatement.length > 20);
    assert.ok(mod.formalDefinition.length > 20);
    assert.ok(mod.modes.beginner.length > 10);
    assert.ok(mod.modes.developer.length > 10);
    assert.ok(mod.modes.architect.length > 10);
  }
});

test('Curriculum includes 12 capstone projects and reference encyclopedia', () => {
  assert.equal(CAPSTONE_PROJECTS.length, 12);
  assert.ok(ENCYCLOPEDIA_ENTRIES.length >= 30);
  assert.ok(GLOSSARY_TERMS.length >= 10);
  const results = searchCurriculum('Idempotency');
  assert.ok(results.length >= 1);
});
