import assert from 'node:assert/strict'
import test from 'node:test'
import { pointOnPath, type Vec3 } from './path.ts'

test('pointOnPath walks a polyline by length', () => {
  const path: Vec3[] = [[0, 0, 0], [2, 0, 0], [2, 6, 0]]
  assert.deepEqual(pointOnPath(path, 0), [0, 0, 0])
  assert.deepEqual(pointOnPath(path, 0.25), [2, 0, 0])
  assert.deepEqual(pointOnPath(path, 0.625), [2, 3, 0])
  assert.deepEqual(pointOnPath(path, 1), [2, 6, 0])
  assert.deepEqual(pointOnPath(path, 5), [2, 6, 0])
  assert.deepEqual(pointOnPath([[1, 1, 1]], 0.5), [1, 1, 1])
})
