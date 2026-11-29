import assert from 'node:assert/strict'
import test from 'node:test'
import { keyToId, parseBoardKey } from './boardKey.ts'

test('parseBoardKey accepts project and project/feature', () => {
  assert.deepEqual(parseBoardKey('learning'), { project: 'learning', feature: undefined })
  assert.deepEqual(parseBoardKey('learning/db-index-2'), { project: 'learning', feature: 'db-index-2' })
})

test('parseBoardKey rejects bad keys', () => {
  for (const bad of ['../x', 'A/b', 'a/b/c', '', 'a/', '/a', 'a/..', 'a b']) assert.equal(parseBoardKey(bad), null, bad)
})

test('keyToId swaps the slash', () => assert.equal(keyToId('a/b'), 'a__b'))
