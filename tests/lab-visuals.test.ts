import test from 'node:test';
import assert from 'node:assert/strict';
import { labVisual } from '../src/services/lab-visuals.ts';

test('lab icon follows the dynamic test name before its broad category', () => {
  assert.equal(labVisual('Blood Sugar Fasting', 'General Tests').icon, 'diabetes');
  assert.equal(labVisual('Hemoglobin (Hb) Test', 'General Tests').icon, 'water');
  assert.equal(labVisual('Lipid Profile', 'General Tests').icon, 'heart-pulse');
  assert.notEqual(labVisual('Blood Sugar Fasting').foreground, labVisual('Hemoglobin Test').foreground);
});

test('category supplies a fallback and unknown names use a neutral test-tube icon', () => {
  assert.equal(labVisual('Comprehensive Profile', 'Kidney Tests').icon, 'water-sync');
  assert.equal(labVisual('A unique provider test', '').icon, 'test-tube');
});
