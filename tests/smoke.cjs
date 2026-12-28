const assert = require('node:assert/strict')
const fs = require('node:fs')
module.exports = async ({
  app,
  label,
  panel,
  doll,
  file,
  openPanel,
  restore,
  showDoll,
  updateMenu,
  dragging,
  settingsOpened,
  resize,
  sleep,
  flying,
  entry,
  companions,
  newDoll,
  trayMenu,
  tracking,
}) => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const run = (code) => panel.webContents.executeJavaScript(code)
  async function capture(w, name) {
    await wait(350)
    const pic = await w.webContents.capturePage()
    fs.writeFileSync(
      app.getPath('userData') + '/' + name + '.png',
      pic.resize({ width: w.getSize()[0] }).toPNG(),
    )
  }
  console.log(app.getPath('userData'))
  async function press(w, id) {
    const point = await w.webContents.executeJavaScript(`(()=>{
     const r=document.getElementById('${id}').getBoundingClientRect()
     return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}
    })()`)
    assert(point.x > 0 && point.y > 0)
    for (const type of ['mouseDown', 'mouseUp'])
      w.webContents.sendInputEvent({ type, ...point, button: 'left', clickCount: 1 })
    await wait(300)
  }
  async function until(fn) {
    for (let i = 0; i < 60; i++) {
      if (fn()) return
      await wait(100)
    }
    assert.fail('Timed out waiting for ' + fn.toString())
  }

  const widget = (code) => doll.webContents.executeJavaScript(code)
  await capture(panel, 'blank')
  assert(await widget('!current && shells.size === 0'))
  await widget(`
    window.paintedColors = new Set()
    const originalDraw = drawDoll
    drawDoll = (...args) => {
      paintedColors.add(args[1])
      return originalDraw(...args)
    }
    true
  `)
  assert.equal(await run("document.querySelector('.primary').disabled"), true)
  for (const value of ['Build', 'Build V1', 'Build V1 of my portfolio']) {
    await run(
      "document.querySelector('input').value='" +
        value +
        "';document.querySelector('input').dispatchEvent(new Event('input'))",
    )
    await wait(520)
    assert(await run('first===0&&stroke===0'))
  }
  await wait(680)
  await capture(panel, 'brush')
  await wait(950)
  assert(await run('first===1'))
  await capture(panel, 'setup')
  for (const name of ['Sakura', 'Marigold', 'Indigo', 'Iris']) {
    await run("document.querySelector('[title=" + name + "]').click()")
    await capture(panel, name)
  }
  const icon = await run(
    `(()=>{const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.scale(1024,1024);drawDoll(g,'Vermilion',1,0,0);return c.toDataURL()})()`,
  )
  fs.writeFileSync(app.getPath('userData') + '/icon.png', Buffer.from(icon.split(',')[1], 'base64'))
  await run(
    "document.querySelector('[title=Indigo]').click();const field=document.querySelector('input');field.value='';field.dispatchEvent(new Event('input'));field.value='Finish my portfolio';field.dispatchEvent(new Event('input'));document.querySelector('.primary').click()",
  )
  const placedAt = Date.now()
  await until(() => doll.isVisible())
  console.log('Place including brush (ms):', Date.now() - placedAt)
  await wait(300)
  assert(doll.isVisible() && doll.isAlwaysOnTop())
  assert.equal(JSON.parse(fs.readFileSync(file)).color, 'Indigo')
  assert.deepEqual(await widget('[...paintedColors]'), ['Indigo'])
  await capture(doll, 'doll')
  const initial = restore()
  assert.equal(initial.goal, 'Finish my portfolio')
  const pointer = (event) =>
    doll.webContents.executeJavaScript(
      `document.querySelector('#companion').dispatchEvent(new PointerEvent('${event}'))`,
    )
  await pointer('pointerenter')
  await wait(420)
  assert(label.isVisible() && !label.isFocused())
  assert.equal(await label.webContents.executeJavaScript('document.body.textContent'), initial.goal)
  await pointer('pointerleave')
  await wait(80)
  assert(!label.isVisible())
  assert(Number.isInteger(initial.seed) && initial.started)
  resize(148)
  await wait(300)
  assert.equal(doll.getSize()[0], 148)
  assert.equal(restore().size, 148)
  const beforeSleep = doll.getPosition()
  const flights = ['darwin', 'win32'].includes(process.platform) && !(await run('reduced.matches'))
  const windows = () => require('electron').BrowserWindow.getAllWindows().length
  const baseline = windows()
  await sleep(0.04)
  await until(() => !doll.isVisible())
  if (flights) assert(flying(), 'Snooze must fly toward the tray')
  assert(!doll.isVisible())
  await until(() => doll.isVisible())
  assert(!flying())
  assert.deepEqual(doll.getPosition(), beforeSleep)
  await sleep(1)
  updateMenu()
    .items.find((item) => item.label.startsWith('Wake now'))
    .click()
  await until(() => doll.isVisible() && !flying())
  assert.equal(restore().seed, initial.seed)
  function createFromMenu() {
    const m = updateMenu()
    assert(!m.items.some((i) => i.label === 'Set a goal'))
    m.items.find((i) => i.label === 'Create another Daruma').click()
  }
  openPanel()
  await wait(300)
  await capture(panel, 'active')
  assert(await run(`(() => {
    const button = document.querySelector('#settings').getBoundingClientRect()
    const label = document.querySelector('#settings span').getBoundingClientRect()
    const close = document.querySelector('#close').getBoundingClientRect()
    return Math.abs(button.top + button.bottom - label.top - label.bottom) < 1 &&
      Math.abs(button.top + button.bottom - close.top - close.bottom) < 1
  })()`))
  await press(panel, 'settings')
  await until(settingsOpened)
  await wait(350)
  assert(await run("!document.querySelector('#ritual, #preview')"))
  await press(panel, 'close')
  assert(!panel.isVisible() && doll.isVisible())
  createFromMenu()
  await until(() => companions.size === 2 && [...companions][1].panel?.isVisible())
  const draft = [...companions][1]
  assert(draft.panel.isFocused())
  assert(!updateMenu().items.some((i) => i.label === 'Set a goal'))
  await draft.panel.webContents.executeJavaScript(
    "document.querySelector('input').value='Do not save'",
  )
  await press(draft.panel, 'close')
  assert(!fs.existsSync(draft.file) && companions.size === 1)
  const other = await newDoll()
  const runOther = (code) => other.panel.webContents.executeJavaScript(code)
  await runOther(
    "const input=document.querySelector('input');input.value='Sketch a mountain';input.dispatchEvent(new Event('input'));document.querySelector('.primary').click()",
  )
  await wait(1600)
  assert.equal(companions.size, 2)
  trayMenu().items.find(i => i.label === 'Hide all').click()
  await until(() => !doll.isVisible() && !other.doll.isVisible() && !flying() && !other.flying())
  assert(!tracking())
  trayMenu().items.find(i => i.label === 'Show all').click()
  await until(() => doll.isVisible() && other.doll.isVisible() && !flying() && !other.flying())
  assert(tracking())
  assert.equal(other.restore().goal, 'Sketch a mountain')
  assert.notDeepEqual(other.doll.getPosition(), doll.getPosition())
  other.openPanel()
  await wait(300)
  await press(other.panel, 'action')
  await wait(1700)
  assert(other.restore().done)
  assert(await runOther("document.querySelector('#action').textContent==='Burn Daruma'"))
  await press(other.panel, 'action')
  await until(() => other.entry.overlay?.isVisible())
  assert(!other.panel.isVisible() && doll.isVisible())
  for (let i = 0; i < 75 && companions.size > 1; i++) await wait(150)
  assert.equal(companions.size, 1)
  assert(!fs.existsSync(other.file))
  assert.equal(restore().seed, initial.seed)
  doll.focus()
  await wait(120)
  for (const type of ['pointercancel', 'lostpointercapture']) {
    doll.webContents.sendInputEvent({
      type: 'mouseDown',
      x: 60,
      y: 60,
      button: 'left',
      clickCount: 1,
    })
    await wait(100)
    assert(dragging())
    await widget(
      "document.querySelector('#companion').dispatchEvent(new PointerEvent('" + type + "'))",
    )
    doll.webContents.sendInputEvent({
      type: 'mouseUp',
      x: 60,
      y: 60,
      button: 'left',
      clickCount: 1,
    })
    await wait(180)
    assert(!dragging() && !panel.isVisible())
  }
  entry.pauseGaze()
  doll.webContents.send('glance', { x: 1, y: 0, follow: true })
  await capture(doll, 'glance')
  assert(await widget('reduced.matches||look.x>.85'))
  doll.webContents.send('glance', { x: -1, y: 0, follow: true })
  await wait(280)
  assert(await widget('reduced.matches||look.x<-.8'))
  await widget(`(async()=>{
    const el=document.querySelector('#companion')
    const p=physics(el)
    p.press()
    await new Promise(resolve=>setTimeout(resolve,80))
    if(!reduced.matches&&!el.querySelector('canvas').style.transform.includes('scale'))throw Error('Missing squish')
    p.lean(1)
    await new Promise(resolve=>setTimeout(resolve,65))
    p.release(true)
  })()`)
  await doll.webContents.executeJavaScript("document.querySelector('button#companion').click()")
  await wait(350)
  assert(panel.isVisible())
  updateMenu()
    .items.find((item) => item.label === 'Hide Daruma')
    .click()
  await until(() => !doll.isVisible())
  assert(!panel.isVisible())
  if (flights) assert(flying(), 'Hide must fly toward the tray')
  await until(() => !flying())
  assert(!tracking() && windows() === baseline)
  const show = () => trayMenu().items.find(i => i.label === 'Show Daruma').click()
  show()
  if (flights) await until(flying)
  await until(() => doll.isVisible() && !flying())
  assert(tracking() && windows() === baseline)
  assert.deepEqual(doll.getPosition(), beforeSleep)
  assert.equal(restore().color, 'Indigo')
  entry.hide()
  show()
  await wait(1000)
  assert(doll.isVisible() && !flying() && windows() === baseline)
  console.log('Indigo, Hide, Show, rapid reversal and temporary window cleanup passed')
  openPanel()
  await wait(300)
  await run("document.querySelector('#action').click()")
  await wait(1500)
  assert(restore().done)
  await capture(panel, 'done')
  assert(
    await run(`(()=>{
    const goal=document.querySelector('#goal')
    const original=goal.textContent
    fitGoal(goal,'夢'.repeat(100),22)
    const fits=goal.scrollHeight<=goal.clientHeight && document.querySelector('#save').getBoundingClientRect().bottom<innerHeight
    fitGoal(goal,original,22)
    return fits
  })()`),
  )
  const click = (id) => run("document.getElementById('" + id + "').click()")
  await click('save')
  await wait(400)
  const png = fs.readFileSync(app.getPath('userData') + '/keepsake.png')
  assert.equal(png.readUInt32BE(16), 1284)
  assert.equal(restore().seed, initial.seed)
  await press(panel, 'close')
  assert(!panel.isVisible() && restore().done)
  openPanel()
  await wait(300)

  // Simulate an interrupted save immediately before the farewell.
  fs.copyFileSync(file, file + '.tmp')
  await press(panel, 'action')
  await until(() => entry.overlay?.isVisible() && !fs.existsSync(file))
  assert(!fs.existsSync(file + '.tmp'))
  if (process.platform === 'darwin' || process.platform === 'win32') {
    for (let i = 0; i < 150 && companions.size; i++) await wait(100)
    assert.equal(companions.size, 0)
    assert(!tracking())
    const idle = trayMenu()
    assert(!idle.items.some(i => i.label === 'View goal'))
    idle.items.find(i => i.label === 'Create a Daruma').click()
    await until(() => [...companions][0]?.panel?.isVisible())
    const blank = [...companions][0]
    await press(blank.panel, 'close')
    assert(!companions.size && !fs.existsSync(file))
    app.emit('second-instance')
    await until(() => [...companions][0]?.panel?.isVisible())
    const next = [...companions][0]
    await next.panel.webContents.executeJavaScript(`
      const field = document.querySelector('input')
      field.value = 'My next goal'
      field.dispatchEvent(new Event('input'))
      document.querySelector('[title=Indigo]').click()
    `)
    await wait(2350)
    const readyAt = Date.now()
    await next.panel.webContents.executeJavaScript("document.querySelector('.primary').click()")
    await until(() => next.doll.isVisible())
    await next.doll.webContents.executeJavaScript(`new Promise(resolve =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(current.color))))`).then(color => assert.equal(color, 'Indigo'))
    console.log('Place after brush, through two display frames (ms):', Date.now() - readyAt)
    assert.equal(next.state.goal, 'My next goal')
    assert(tracking())
    assert(trayMenu().items.some(i => i.label === 'Create another Daruma'))
    console.log('Desktop checks passed')
    trayMenu().items.find(i => i.label === 'Quit Daruma').click()
  } else console.log('Desktop checks passed')
}
