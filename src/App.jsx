import { useState, useEffect, useCallback } from 'react'
import StickyNote from './components/StickyNote'
import './App.css'

const COLORS = ['#fef08a', '#86efac', '#93c5fd', '#f9a8d4', '#fdba74', '#c4b5fd']

const now = new Date().toISOString()
const DEFAULT_NOTES = [
  {
    id: 1,
    content: 'NoteIt\'e hoş geldin! 👋\nNot eklemek için + butonuna bas.',
    color: '#fef08a',
    x: 60,
    y: 60,
    width: 220,
    height: 200,
    pinned: false,
    createdAt: now,
    updatedAt: now,
  },
]

export default function App() {
  const [notes, setNotes] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [username, setUsername] = useState('')

  useEffect(() => {
    async function init() {
      // Kullanıcı adını al
      if (window.electronAPI?.getUsername) {
        const u = await window.electronAPI.getUsername()
        setUsername(u || '')
      }
      // Notları yükle
      if (window.electronAPI?.loadNotes) {
        const saved = await window.electronAPI.loadNotes()
        setNotes(saved.length > 0 ? saved : DEFAULT_NOTES)
      } else {
        setNotes(DEFAULT_NOTES)
      }
      setLoaded(true)
    }
    init()
  }, [])

  const persistNotes = useCallback((updatedNotes) => {
    if (window.electronAPI?.saveNotes) {
      window.electronAPI.saveNotes(updatedNotes)
    }
  }, [])

  function addNote() {
    const ts = new Date().toISOString()
    const newNote = {
      id: Date.now(),
      content: '',
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      x: 80 + Math.random() * 200,
      y: 80 + Math.random() * 150,
      width: 220,
      height: 200,
      pinned: false,
      createdAt: ts,
      updatedAt: ts,
    }
    const updated = [...notes, newNote]
    setNotes(updated)
    persistNotes(updated)
  }

  function updateNote(id, changes) {
    // İçerik değişiyorsa updatedAt'i güncelle
    const ts = new Date().toISOString()
    const patch = 'content' in changes ? { ...changes, updatedAt: ts } : changes
    const updated = notes.map((n) => (n.id === id ? { ...n, ...patch } : n))
    setNotes(updated)
    persistNotes(updated)
  }

  function deleteNote(id) {
    const updated = notes.filter((n) => n.id !== id)
    setNotes(updated)
    persistNotes(updated)
  }

  function bringToFront(id) {
    setNotes((prev) => {
      const note = prev.find((n) => n.id === id)
      if (!note) return prev
      return [...prev.filter((n) => n.id !== id), note]
    })
  }

  if (!loaded) return null

  return (
    <div className="app">
      <header className="toolbar">
        <span className="toolbar-title">NoteIt</span>
        <button className="btn-add" onClick={addNote} title="Yeni not ekle">
          + Yeni Not
        </button>
        <span className="note-count">{notes.length} not</span>
      </header>

      <div className="canvas">
        {notes.map((note) => (
          <StickyNote
            key={note.id}
            note={note}
            username={username}
            onUpdate={(changes) => updateNote(note.id, changes)}
            onDelete={() => deleteNote(note.id)}
            onFocus={() => bringToFront(note.id)}
          />
        ))}
        {notes.length === 0 && (
          <div className="empty-canvas">
            <p>Henüz not yok.</p>
            <p>Yukarıdaki <strong>+ Yeni Not</strong> butonuna bas!</p>
          </div>
        )}
      </div>
    </div>
  )
}
