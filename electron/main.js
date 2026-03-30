const { app, BrowserWindow, ipcMain, screen } = require('electron')
const path = require('path')
const fs = require('fs')
const os = require('os')

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

// Notları diske kaydet/yükle
const dataPath = path.join(app.getPath('userData'), 'notes.json')

function loadNotes() {
  try {
    if (fs.existsSync(dataPath)) {
      return JSON.parse(fs.readFileSync(dataPath, 'utf-8'))
    }
  } catch (e) {
    console.error('Notlar yüklenemedi:', e)
  }
  return []
}

function saveNotes(notes) {
  try {
    fs.writeFileSync(dataPath, JSON.stringify(notes, null, 2), 'utf-8')
  } catch (e) {
    console.error('Notlar kaydedilemedi:', e)
  }
}

let mainWindow

function createMainWindow() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize

  mainWindow = new BrowserWindow({
    width: 1000,
    height: 680,
    minWidth: 720,
    minHeight: 500,
    x: Math.floor(width / 2 - 500),
    y: Math.floor(height / 2 - 340),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1a1a2e',
    show: false,
    title: 'NoteIt',
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.once('ready-to-show', () => mainWindow.show())
}

// IPC Handlers
ipcMain.handle('notes:load', () => loadNotes())

ipcMain.handle('notes:save', (_event, notes) => {
  saveNotes(notes)
  return true
})

ipcMain.handle('system:username', () => {
  try { return os.userInfo().username } catch { return '' }
})

app.whenReady().then(() => {
  createMainWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
