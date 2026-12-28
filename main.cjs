const { app, BrowserWindow, Menu, Tray, nativeImage, ipcMain, screen, dialog } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { valid, change, fit, sizes, availableSpot } = require('./state.cjs')
const mac = process.platform === 'darwin',
  check = process.argv.includes('--check-daruma')
const keepTray = mac || process.platform === 'win32'
const { randomUUID } = require('node:crypto')
if (check)
  app.setPath('userData', fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'daruma-')))
const directory = app.getPath('userData')
const companions = new Set()
const handlers = new Map()
let gazeTimer,
  tray,
  quitting = false,
  draft = null,
  starting = true
// Share a click-through tooltip. A new hover invalidates pending layout replies.
let label,
  hovered,
  hoverTimer,
  sequence = 0
function hideLabel(owner) {
  if (!hovered || hovered !== owner) return
  clearTimeout(hoverTimer)
  hovered = null
  if (!label.isDestroyed()) label.hide()
}
function hoverGoal(doll, goal) {
  hideLabel(hovered)
  hovered = doll
  const id = ++sequence
  hoverTimer = setTimeout(() => label.webContents.send('state', { goal, id }), 230)
}
async function prepareLabel() {
  label = new BrowserWindow({
    width: 270,
    height: 100,
    show: false,
    transparent: true,
    frame: false,
    focusable: false,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      sandbox: true,
      backgroundThrottling: false,
    },
  })
  label.setIgnoreMouseEvents(true)
  label.setAlwaysOnTop(true, 'pop-up-menu')
  label.setVisibleOnAllWorkspaces(true, {
    visibleOnFullScreen: true,
    skipTransformProcessType: true,
  })
  handlers.set(label.webContents, (_, action, { id, width, height }) => {
    if (action !== 'measured' || id !== sequence || !hovered?.isVisible()) return
    const box = hovered.getBounds()
    const area = screen.getDisplayMatching(box).workArea
    const x = Math.max(
      area.x,
      Math.min(area.x + area.width - width, Math.round(box.x + (box.width - width) / 2)),
    )
    const above = box.y - height - 4
    label.setBounds({ x, y: above >= area.y ? above : box.y + box.height + 4, width, height })
    label.showInactive()
  })
  await label.loadFile('label.html')
}
let privacyWindow
async function showPrivacy() {
  if (privacyWindow && !privacyWindow.isDestroyed()) {
    privacyWindow.show()
    return
  }
  const win = privacyWindow = new BrowserWindow({
    width: 640, height: 660, show: false, autoHideMenuBar: true,
    backgroundColor: '#fffaef',
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  })
  win.webContents.on('will-navigate', event => event.preventDefault())
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (['https://www.apple.com/legal/privacy/', 'https://privacy.microsoft.com/privacystatement',
      'https://github.com/madebyramya/daruma/issues'].includes(url))
      require('electron').shell.openExternal(url).catch(() => dialog.showErrorBox('Could not open link', url))
    return { action: 'deny' }
  })
  try {
    await win.loadFile('privacy.html')
    if (!win.isDestroyed()) win.show()
  } catch (error) {
    if (!win.isDestroyed()) win.destroy()
    throw error
  }
}
function globalItems() {
  const count = [...companions].filter((c) => c.state).length
  const items = [{
    label: count ? 'Create another Daruma' : 'Create a Daruma',
    click: () => setImmediate(() => newDoll()),
  }]
  if (count > 1)
    items.push(
      { label: 'Hide all', click: () => companions.forEach((c) => c.hide()) },
      { label: 'Show all', click: () => companions.forEach((c) => c.show()) },
    )
  // Store packages use the startup task declared in AppxManifest.xml.
  if (process.windowsStore)
    items.push({
      label: 'Windows startup settings…',
      click: () => require('electron').shell.openExternal('ms-settings:startupapps').catch(() =>
        dialog.showErrorBox('Open Windows Settings', 'Go to Apps → Startup to change when Daruma opens.')),
    })
  else if (app.isPackaged && (mac || process.platform === 'win32'))
    items.push({
      label: 'Open at login',
      type: 'checkbox',
      checked: app.getLoginItemSettings().openAtLogin,
      click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }),
    })
  items.push(
    { type: 'separator' },
    { label: 'Privacy Policy…', click: () => showPrivacy().catch(e => dialog.showErrorBox('Could not open policy', e.message)) },
    { label: 'Quit Daruma', click: () => app.quit() },
  )
  return items
}
function refresh() {
  if (!tray || quitting) return
  const active = [...companions].filter((c) => c.state)
  const visible = active.some(c => c.doll && !c.doll.isDestroyed() && c.doll.isVisible())
  if (visible && !gazeTimer) gazeTimer = setInterval(trackCursor, 50).unref()
  if (!visible && gazeTimer) {
    clearInterval(gazeTimer)
    gazeTimer = null
  }
  const items =
    active.length === 1
      ? active[0].items()
      : active.map((c, i) => ({
          label: i + 1 + ' · ' + c.state.goal.replaceAll('&', '&&'),
          submenu: c.items(),
        }))
  const menu = Menu.buildFromTemplate([...items, ...globalItems()])
  tray.setContextMenu(menu)
  return menu
}
function newDoll() {
  if (draft) {
    draft.open()
    return
  }
  const first = path.join(directory, 'goal.json')
  const file =
    fs.existsSync(first) || [...companions].some((c) => c.file === first)
      ? path.join(directory, 'goal-' + randomUUID() + '.json')
      : first
  return createCompanion(file)
}
ipcMain.handle('action', (e, a, data) => handlers.get(e.sender)?.(e, a, data))
async function createCompanion(file) {
  let settingsOpened = false
  let size = 112,
    wakeTimer,
    wakeAt,
    nextGlance = 0,
    lastLook = null,
    loaded = false
  let state = null,
    panel,
    doll,
    drag,
    ceremony = false,
    overlay,
    watchdog
  const entry = {
    file,
    get state() {
      return state
    },
    get doll() {
      return doll
    },
    get panel() {
      return panel
    },
    get overlay() {
      return overlay
    },
    open: openPanel,
    closeDetails: () => {
      if (state && !ceremony && panel?.isVisible()) panel.hide()
    },
    show: () => {
      if (state && !ceremony) showDoll(true)
    },
    hide: () => {
      if (state && !ceremony) hideDaruma()
    },
    items,
    glance,
    pauseGaze: () => {
      nextGlance = Date.now() + 1450
      lastLook = null
    },
    adjust: () => {
      if (state) place(state.position)
    },
  }
  function restore() {
    if (!fs.existsSync(file)) return null
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!valid(saved)) throw Error('Could not read ' + file)
    return saved
  }
  function save(action, data) {
    const next = change(state, action, data)
    const temporary = file + '.tmp'
    // Clear an interrupted save before replacing or burning this specific goal.
    fs.rmSync(temporary, { force: true })
    if (next) {
      try {
        fs.writeFileSync(temporary, JSON.stringify(next), { mode: 0o600, flag: 'wx' })
        fs.renameSync(temporary, file)
      } catch (error) {
        fs.rmSync(temporary, { force: true })
        throw error
      }
    } else fs.unlinkSync(file)
    state = next
  }
  function place(position) {
    if (!position)
      position = availableSpot(
        screen.getPrimaryDisplay().workArea,
        size,
        [...companions]
          .filter((c) => c !== entry && c.state && c.doll)
          .map((c) => c.doll.getBounds()),
      )
    const display = position ? screen.getDisplayNearestPoint(position) : screen.getPrimaryDisplay()
    const { x, y } = fit(position, display.workArea, size)
    doll.setPosition(x, y, false)
  }
  function resize(value) {
    save('resize', value)
    const [x, y] = doll.getPosition()
    const delta = size - value
    size = value
    doll.setSize(size, size)
    place({ x: x + Math.round(delta / 2), y: y + delta })
    storePosition()
    updateMenu()
  }
  let flight, flightTimeout, flightId = 0, hidden = false
  function stopFlight() {
    flightId++
    clearTimeout(flightTimeout)
    if (flight && !flight.isDestroyed()) {
      handlers.delete(flight.webContents)
      flight.destroy()
    }
    flight = null
  }
  function cancelSleep() {
    stopFlight()
    clearTimeout(wakeTimer)
    wakeAt = null
  }
  function hideDaruma() {
    return sleep(null)
  }
  async function sleep(minutes) {
    cancelSleep()
    hidden = true
    if (minutes !== null) {
      wakeAt = new Date(Date.now() + minutes * 60000)
      wakeTimer = setTimeout(() => showDoll(true), minutes * 60000)
    }
    drag = null
    hideLabel(doll)
    panel.hide()
    refresh()
    if (doll.isVisible()) await fly(false)
  }
  async function fly(returning) {
    const id = flightId
    const currentFlight = () => id === flightId && !quitting && !doll.isDestroyed()
    function land() {
      if (!currentFlight()) return
      if (returning) doll.showInactive()
      else doll.hide()
      stopFlight()
      refresh()
    }
    try {
      if (!keepTray || await doll.webContents.executeJavaScript(
        "matchMedia('(prefers-reduced-motion: reduce)').matches",
      )) return land()
      if (!currentFlight()) return
      let target = tray.getBounds()
      // A Windows icon in the overflow area can have an empty rectangle.
      if (!target.width || !target.height) {
        const { bounds, workArea } = screen.getPrimaryDisplay()
        const top = workArea.y > bounds.y
        target = {
          x: bounds.x + bounds.width - 100,
          y: mac || top ? bounds.y : bounds.y + bounds.height - 1,
          width: 1, height: 1,
        }
      }
      const box = doll.getBounds()
      const display = screen.getDisplayMatching(box)
      const area = display.workArea
      const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n))
      const x = box.x + size / 2,
        y = box.y + size / 2
      // On another monitor aim at the corresponding menu-bar position on this screen.
      const source = screen.getDisplayMatching(target).bounds
      const tx = clamp(
        display.bounds.x +
          ((target.x + target.width / 2 - source.x) * display.bounds.width) / source.width,
        area.x + 3,
        area.x + area.width - 3,
      )
      const ty = clamp(
        display.bounds.y +
          ((target.y + target.height / 2 - source.y) * display.bounds.height) / source.height,
        area.y + 3,
        area.y + area.height - 3,
      )
      const ox0 = Math.max(area.x, Math.floor(Math.min(x, tx) - size))
      const oy0 = Math.max(area.y, Math.floor(Math.min(y, ty) - size - 90))
      const right = Math.min(area.x + area.width, Math.ceil(Math.max(x, tx) + size))
      const bottom = Math.min(area.y + area.height, Math.ceil(Math.max(y, ty) + size))
      const win = (flight = createWindow(right - ox0, bottom - oy0, true))
      win.setIgnoreMouseEvents(true)
      win.setFocusable(false)
      win.setAlwaysOnTop(true, 'pop-up-menu')
      win.setVisibleOnAllWorkspaces(true, {
        visibleOnFullScreen: true,
        skipTransformProcessType: true,
      })
      win.setPosition(ox0, oy0)
      handlers.set(win.webContents, (_, action) => {
        if (!currentFlight()) return
        if (action === 'ready') {
          win.showInactive()
          if (!returning) doll.hide()
          refresh()
        }
        if (action === 'landed') setImmediate(land)
      })
      flightTimeout = setTimeout(land, 2500)
      await win.loadFile('snooze.html')
      if (!currentFlight() || win.isDestroyed()) return
      const [ox, oy] = win.getPosition()
      win.webContents.send('state', {
        state, returning,
        start: { x: x - ox, y: y - oy, size: size * 0.857 },
        end: { x: tx - ox, y: ty - oy },
      })
    } catch {
      land()
    }
  }
  function glance(p) {
    if (wakeAt || ceremony || !state || drag || !doll.isVisible() || Date.now() < nextGlance) return
    const [x, y] = doll.getPosition()
    const dx = p.x - x - size * (state.done ? 0.5 : 0.635),
      dy = p.y - y - size * 0.38
    const r = Math.hypot(dx, dy)
    const reach = size / 2 + 175
    const amount = Math.max(0, Math.min(1, (reach - r) / 55)) / Math.max(r, size * 0.16)
    const target = { x: dx * amount, y: dy * amount, follow: true }
    if (lastLook && lastLook.x === target.x && lastLook.y === target.y) return
    lastLook = target
    doll.webContents.send('glance', target)
  }
  function items() {
    if (ceremony) return [{ label: 'Farewell in progress', enabled: false }]
    const items = state ? [{ label: 'View goal', click: openPanel }] : []
    if (state)
      items.push(
        {
          label: wakeAt
            ? 'Wake now (snoozed until ' +
              wakeAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) +
              ')'
            : !hidden
              ? 'Hide Daruma'
              : 'Show Daruma',
          click: () => {
            if (!hidden) hideDaruma()
            else showDoll(true)
          },
        },
        {
          label: 'Snooze for',
          submenu: [15, 30, 60, 120].map((n) => ({
            label: n < 60 ? n + ' minutes' : n === 60 ? '1 hour' : '2 hours',
            click: () => sleep(n),
          })),
        },
        {
          label: 'Size',
          submenu: sizes.map((n, i) => ({
            label: ['Small', 'Medium', 'Large', 'Extra large'][i],
            type: 'radio',
            checked: size === n,
            click: () => resize(n),
          })),
        },
        {
          label: 'Return to corner',
          click: () => {
            place()
            storePosition()
            showDoll()
          },
        },
      )
    return items
  }
  function updateMenu() {
    refresh()
    return Menu.buildFromTemplate([...items(), ...globalItems()])
  }
  function storePosition() {
    try {
      const [x, y] = doll.getPosition()
      save('move', { x, y })
    } catch {
      dialog.showErrorBox(
        'Position could not be saved',
        'Check available space and file permissions.',
      )
    }
  }
  function openPanel() {
    hideLabel(doll)
    if (!loaded || panel.isDestroyed() || ceremony) return
    for (const c of companions) if (c !== entry) c.closeDetails()
    cancelSleep()
    updateMenu()
    if (!panel.isVisible()) {
      panel.setSize(428, state ? 550 : 590)
      panel.webContents.send('state', state)
      panel.center()
    }
    if (mac) app.focus({ steal: true })
    panel.show()
    panel.moveTop()
    panel.focus()
  }
  function showDoll(animateReturn = false) {
    if (quitting || !state || doll.isDestroyed() || panel.isDestroyed()) return
    const returning = animateReturn && hidden && !doll.isVisible()
    cancelSleep()
    hidden = false
    panel.hide()
    doll.webContents.send('state', state)
    place(state.position)
    lastLook = null
    if (returning) fly(true)
    else doll.showInactive()
    updateMenu()
  }
  function dismiss() {
    if (ceremony) return
    if (state) showDoll()
    else dispose()
  }
  function createWindow(width, height, widget) {
    const w = new BrowserWindow({
      width,
      height,
      show: false,
      frame: false,
      resizable: false,
      acceptFirstMouse: true,
      fullscreenable: false,
      transparent: true,
      hasShadow: !widget,
      skipTaskbar: widget,
      movable: !widget,
      alwaysOnTop: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
      },
    })
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    w.webContents.on('will-navigate', (e) => e.preventDefault())
    w.on('close', (e) => {
      if (!quitting) {
        e.preventDefault()
        if (widget) {
          w.hide()
          updateMenu()
        } else dismiss()
      }
    })
    return w
  }
  function dispose() {
    if (quitting || !companions.has(entry)) return
    hideLabel(doll)
    cancelSleep()
    clearTimeout(watchdog)
    if (draft === entry) draft = null
    companions.delete(entry)
    for (const w of [overlay, panel, doll])
      if (w && !w.isDestroyed()) {
        handlers.delete(w.webContents)
        w.destroy()
      }
    refresh()
    if (!keepTray && !companions.size && !starting) app.quit()
  }
  async function beginRitual() {
    if (!state?.done) throw Error('Incomplete goal')
    ceremony = true
    hideLabel(doll)
    cancelSleep()
    drag = null
    try {
      const { x, y, width } = doll.getBounds()
      const area = screen.getDisplayMatching(doll.getBounds()).workArea
      const w = Math.min(area.width, 3 * width),
        h = Math.min(area.height, 4 * width)
      overlay = createWindow(w, h, true)
      overlay.setIgnoreMouseEvents(true)
      overlay.setFocusable(false)
      overlay.setAlwaysOnTop(true, 'pop-up-menu')
      overlay.setVisibleOnAllWorkspaces(true, {
        visibleOnFullScreen: true,
        skipTransformProcessType: true,
      })
      overlay.setPosition(
        Math.max(area.x, Math.min(x - width, area.x + area.width - w)),
        Math.max(area.y, Math.min(y - Math.round(2.6 * width), area.y + area.height - h)),
      )
      handlers.set(overlay.webContents, (_, action) => {
        if (action === 'ended') setImmediate(dispose)
      })
      await overlay.loadFile('embers.html')
      if (quitting || overlay.isDestroyed() || doll.isDestroyed() || panel.isDestroyed()) return
      const [ox, oy] = overlay.getPosition()
      overlay.webContents.send('state', { ...state, x: x - ox, y: y - oy, size: width })
      save('burn')
      doll.hide()
      panel.hide()
      overlay.showInactive()
      refresh()
      watchdog = setTimeout(dispose, 12500)
    } catch (error) {
      if (quitting) return
      if (overlay && !overlay.isDestroyed()) {
        handlers.delete(overlay.webContents)
        overlay.destroy()
        overlay = null
      }
      ceremony = false
      throw error
    }
  }
  async function handle(event, a, data) {
    if (ceremony) return
    if (event.sender === doll.webContents && state) {
      if (a === 'enter' && !drag && doll.isVisible()) return hoverGoal(doll, state.goal)
      if (['leave', 'menu', 'down'].includes(a)) hideLabel(doll)
      if (a === 'cancel') drag = null
      if (a === 'open') {
        drag = null
        if (doll.isVisible()) openPanel()
      }
      if (a === 'menu') updateMenu().popup({ window: doll })
      if (a === 'down') drag = { p: screen.getCursorScreenPoint(), origin: doll.getPosition() }
      if (a === 'drag' && drag) {
        const p = screen.getCursorScreenPoint()
        place({ x: drag.origin[0] + p.x - drag.p.x, y: drag.origin[1] + p.y - drag.p.y })
      }
      if (a === 'up' && drag) {
        drag = null
        storePosition()
        // Acknowledge a new neighbour without changing either saved position.
        const here = doll.getBounds()
        for (const other of companions) {
          if (other === entry || !other.state || !other.doll.isVisible()) continue
          const there = other.doll.getBounds()
          const dx = there.x + there.width / 2 - here.x - size / 2
          const dy = there.y + there.height / 2 - here.y - size / 2
          const d = Math.hypot(dx, dy)
          if (d > 0 && d < (size + there.width) / 2 + 48) {
            nextGlance = Date.now() + 1450
            lastLook = null
            doll.webContents.send('glance', { x: dx / d, y: dy / d })
            other.pauseGaze()
            other.doll.webContents.send('glance', { x: -dx / d, y: -dy / d })
            break
          }
        }
      }
      return
    }
    if (event.sender !== panel.webContents) return
    if (a === 'keepsake' && state?.done && typeof data === 'string' && data.length < 16000000) {
      const png = Buffer.from(data, 'base64')
      if (!png.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')))
        throw Error('Invalid PNG')
      const destination = check
        ? path.join(app.getPath('userData'), 'keepsake.png')
        : dialog.showSaveDialogSync(panel, {
            title: 'Save your keepsake',
            defaultPath: 'Daruma.png',
            filters: [{ name: 'PNG image', extensions: ['png'] }],
          })
      if (!destination) return false
      fs.writeFileSync(destination, png)
      return true
    }
    if (a === 'close') return dismiss()
    if (a === 'settings' && state) {
      const options = Menu.buildFromTemplate([
        ...items().slice(1),
        { type: 'separator' },
        ...globalItems(),
      ])
      if (check)
        options.once('menu-will-show', () => {
          settingsOpened =
            options.items.some((item) => item.label === 'Size') &&
            options.items.some((item) => item.label === 'Create another Daruma') &&
            options.items.some((item) => item.label === 'Privacy Policy…')
          setTimeout(() => options.closePopup(panel), 150)
        })
      options.popup({ window: panel, x: 260, y: 54 })
      return
    }
    if (a === 'burn') return beginRitual()
    if (!['start', 'finish'].includes(a)) return
    if (a === 'start')
      data = {
        ...data,
        position: availableSpot(
          screen.getPrimaryDisplay().workArea,
          size,
          [...companions].filter((c) => c !== entry && c.state).map((c) => c.doll.getBounds()),
        ),
      }
    save(a, data)
    if (a === 'start') {
      draft = null
      showDoll()
    }
    if (a === 'finish') doll.webContents.send('state', state)
    return state
  }
  state = restore()
  if (!state) draft = entry
  companions.add(entry)
  size = state?.size || 112
  panel = createWindow(428, 590, false)
  doll = createWindow(size, size, true)
  doll.on('hide', () => hideLabel(doll))
  doll.setAlwaysOnTop(true, 'floating')
  doll.setVisibleOnAllWorkspaces(true, {
    visibleOnFullScreen: true,
    skipTransformProcessType: true,
  })
  handlers.set(panel.webContents, handle)
  handlers.set(doll.webContents, handle)
  await Promise.all([panel.loadFile('index.html'), doll.loadFile('index.html', { hash: 'doll' })])
  loaded = true
  updateMenu()
  if (state) showDoll()
  else openPanel()
  return {
    app,
    label,
    panel,
    doll,
    file,
    openPanel,
    restore,
    showDoll,
    updateMenu,
    flying: () => flight?.isVisible(),
    dragging: () => !!drag,
    settingsOpened: () => settingsOpened,
    resize,
    sleep,
    entry,
    companions,
    newDoll,
    trayMenu: refresh,
    tracking: () => !!gazeTimer,
  }
}
function activate() {
  if (starting || quitting) return
  const c = draft || [...companions].find((c) => c.state)
  if (c) c.open()
  else newDoll()
}
function trackCursor() {
  if (quitting) return
  const visible = [...companions].filter(
    (c) => c.state && c.doll && !c.doll.isDestroyed() && c.doll.isVisible(),
  )
  if (!visible.length) return
  const cursor = screen.getCursorScreenPoint()
  for (const c of visible) c.glance(cursor)
}
async function ready() {
  app.dock?.hide()
  await prepareLabel()
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      { label: 'Daruma', submenu: [{ role: 'quit' }] },
      { role: 'editMenu' },
    ]),
  )
  const icon = nativeImage
    .createFromPath(path.join(__dirname, mac ? 'trayTemplate.png' : 'icon.png'))
    .resize({ width: 18, height: 18 })
  if (mac) icon.setTemplateImage(true)
  tray = new Tray(icon)
  tray.setToolTip('Daruma')
  if (!mac) tray.on('click', activate)
  const files = fs
    .readdirSync(directory)
    .filter((name) => /^goal(?:-[a-f0-9-]{36})?\.json$/.test(name))
  let first
  if (!files.length) first = await newDoll()
  else for (const file of files) await createCompanion(path.join(directory, file))
  starting = false
  for (const name of ['display-removed', 'display-metrics-changed'])
    screen.on(name, () => companions.forEach((c) => c.adjust()))
  if (check) {
    await showPrivacy()
    if (privacyWindow.getTitle() !== 'Daruma desktop privacy policy') throw Error('Privacy policy failed to load')
    privacyWindow.destroy()
    await require('./tests/smoke.cjs')(first)
  }
}
// app.exit() skips before-quit, including when a desktop check fails.
function stopTracking() {
  quitting = true
  clearInterval(gazeTimer)
  clearTimeout(hoverTimer)
  hovered = null
}
app.on('before-quit', stopTracking)
app.on('activate', activate)
app.on('second-instance', activate)
if (!app.requestSingleInstanceLock()) app.quit()
else
  app
    .whenReady()
    .then(ready)
    .catch((e) => {
      stopTracking()
      console.error(e)
      if (!check) dialog.showErrorBox('Daruma could not open', e.message)
      app.exit(1)
    })
