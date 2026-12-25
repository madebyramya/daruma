const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('desktop', {
  send: (action, data) => ipcRenderer.invoke('action', action, data),
  glance: (fn) => ipcRenderer.on('glance', (_, direction) => fn(direction)),
  listen: (fn) => ipcRenderer.on('state', (_, s) => fn(s)),
})
