const test = require('node:test')
const assert = require('node:assert/strict')
const { valid, change, fit } = require('../state.cjs')
const { pigment, colors } = require('../doll.js')
const goal = { goal: ' Portfolio ', color: 'Jade' }
test('only one intention, only completed goals can burn', () => {
  const active = change(null, 'start', goal)
  assert.equal(active.goal, 'Portfolio')
  assert.throws(() => change(active, 'start', goal))
  assert.throws(() => change(active, 'burn'))
  const placed = change(active, 'move', { x: -300, y: 80 })
  const done = change(placed, 'finish')
  assert.deepEqual(done.position, placed.position)
  assert.equal(done.done, true)
  assert.equal(change(done, 'burn'), null)
})
test('rejects invalid input and damaged saved positions', () => {
  for (const g of ['  ', 'x'.repeat(101), null, 5])
    assert.throws(() => change(null, 'start', { ...goal, goal: g }))
  assert.throws(() => change(null, 'start', { ...goal, color: 'toString' }))
  assert(!valid({ ...goal, done: true, position: { x: '3', y: 0 } }))
})
test('display bounds include negative coordinates and menu bar offsets', () => {
  const area = { x: -1400, y: 25, width: 1400, height: 875 }
  assert.deepEqual(fit(null, area, 112), { x: -136, y: 764 })
  assert.deepEqual(fit({ x: 400, y: -100 }, area, 112), { x: -112, y: 25 })
})
test('pigments preserve paper and gold', () => {
  for (const name in colors) {
    for (const rgb of [
      [255, 245, 225],
      [251, 178, 38],
    ])
      assert.deepEqual(pigment(...rgb, name), rgb)
  }
})
test('size, design and dates survive saving and completion', () => {
  const active = change(null, 'start', { ...goal, seed: 921 })
  assert.throws(() => change(active, 'resize', -1))
  const resized = change(active, 'resize', 192)
  const done = change(JSON.parse(JSON.stringify(resized)), 'finish')
  assert.equal(done.seed, 921)
  assert.equal(done.size, 192)
  assert.equal(done.started, active.started)
  assert(done.finished >= active.started)
  assert(valid({ ...goal, done: false }))
})
test('new dolls avoid occupied corners and wrap to a new row', () => {
  const { availableSpot } = require('../state.cjs')
  const area = { x: 0, y: 0, width: 260, height: 400 }
  const taken = []
  for (let i = 0; i < 4; i++) {
    const spot = availableSpot(area, 112, taken)
    assert(taken.every((b) => Math.abs(b.x - spot.x) >= 112 || Math.abs(b.y - spot.y) >= 112))
    taken.push({ ...spot, width: 112, height: 112 })
  }
})
