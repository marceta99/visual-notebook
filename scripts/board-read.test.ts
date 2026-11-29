import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeBoard, richTextToString } from './board-read.ts'

const rt = (...lines: string[]) => ({ type: 'doc', content: lines.map((t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] })) })
const shape = (id: string, type: string, x: number, y: number, parentId: string, props: object) => ({ id: `shape:${id}`, typeName: 'shape', type, x, y, parentId, props })

const snap = {
  store: {
    'page:page': { id: 'page:page', typeName: 'page' },
    'shape:f': shape('f', 'frame', 100, 200, 'page:page', { name: 'Plan', w: 400, h: 300 }),
    'shape:n': shape('n', 'note', 10.4, 20.6, 'shape:f', { color: 'violet', richText: rt('hello', 'world') }),
    'shape:g': shape('g', 'geo', 0, 0, 'page:page', { geo: 'rectangle', color: 'blue', richText: rt('DB') }),
    'shape:s': shape('s', 'scene', 500, 0, 'page:page', { scene: '1-intro', board: 'a/b', w: 1, h: 1 }),
    'shape:a': shape('a', 'arrow', 0, 0, 'page:page', { richText: rt('reads') }),
    'binding:1': { id: 'binding:1', typeName: 'binding', fromId: 'shape:a', toId: 'shape:g', props: { terminal: 'start' } },
    'binding:2': { id: 'binding:2', typeName: 'binding', fromId: 'shape:a', toId: 'shape:s', props: { terminal: 'end' } },
  },
}

test('richTextToString joins paragraphs with newlines', () => {
  assert.equal(richTextToString(rt('a', 'b')), 'a\nb')
})

test('describeBoard groups by frame and resolves arrows', () => {
  assert.deepEqual(describeBoard(snap, ['plan.md'], 'a/b'), [
    'board a/b',
    'frame "Plan" @100,200 400x300 f',
    '  note[violet] "hello / world" @110,221 n',
    'outside frames',
    '  geo:rectangle[blue] "DB" @0,0 g',
    '  scene "1-intro" @500,0 s',
    'arrows',
    '  DB -> 1-intro "reads"',
    'docs: plan.md',
  ])
})
