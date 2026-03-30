import { useState, useRef, useCallback } from 'react'

const COLORS = ['#fef08a', '#86efac', '#93c5fd', '#f9a8d4', '#fdba74', '#c4b5fd']
const MIN_W = 160
const MIN_H = 140
const CURL_SIZE = 28

// Tarihi Türkçe formatla: "14 Nisan 2025, 14:32"
function formatDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function wordCount(text) {
  if (!text?.trim()) return 0
  return text.trim().split(/\s+/).length
}

export default function StickyNote({ note, username, onUpdate, onDelete, onFocus }) {
  const [editing, setEditing] = useState(false)
  const [hoverPreview, setHoverPreview] = useState(false)
  const [showTooltip, setShowTooltip] = useState(false)
  const noteRef = useRef(null)
  const tooltipTimer = useRef(null)
  const dragState = useRef(null)

  const isMin = note.minimized ?? false

  // --- Sürükleme ---
  const onDragStart = useCallback((e) => {
    if (
      e.target.closest('.note-actions') ||
      e.target.closest('.note-curl') ||
      e.target.tagName === 'TEXTAREA'
    ) return
    e.preventDefault()
    onFocus()
    dragState.current = {
      startX: e.clientX - note.x,
      startY: e.clientY - note.y,
    }

    function onMove(e) {
      if (!dragState.current) return
      onUpdate({ x: e.clientX - dragState.current.startX, y: e.clientY - dragState.current.startY })
    }
    function onUp() {
      dragState.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [note.x, note.y, onUpdate, onFocus])

  // --- Köşe kıvrığı: küçült / büyüt ---
  const handleCurlClick = useCallback((e) => {
    e.stopPropagation()
    onUpdate({ minimized: !isMin })
    setHoverPreview(false)
  }, [isMin, onUpdate])

  // --- Tooltip göster/gizle (300ms gecikme) ---
  const handleMouseEnter = useCallback(() => {
    if (isMin) { setHoverPreview(true); return }
    tooltipTimer.current = setTimeout(() => setShowTooltip(true), 300)
  }, [isMin])

  const handleMouseLeave = useCallback(() => {
    clearTimeout(tooltipTimer.current)
    setShowTooltip(false)
    setHoverPreview(false)
  }, [])

  // Tooltip içeriği
  const createdAt = note.createdAt || new Date(note.id).toISOString()
  const updatedAt = note.updatedAt || createdAt
  const words = wordCount(note.content)
  const chars = note.content?.length ?? 0

  return (
    <div
      ref={noteRef}
      className={`sticky-note${isMin ? ' minimized' : ''}`}
      style={{
        left: note.x,
        top: note.y,
        width: isMin ? CURL_SIZE : note.width,
        height: isMin ? CURL_SIZE : note.height,
        background: note.color,
        zIndex: note.pinned ? 9999 : undefined,
      }}
      onMouseDown={onDragStart}
      onClick={onFocus}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* ── Normal içerik ── */}
      <div className="note-header">
        <div className="note-drag-handle" />
        <div className="note-actions">
          {COLORS.map((c) => (
            <button
              key={c}
              className={`color-dot ${note.color === c ? 'active' : ''}`}
              style={{ background: c }}
              onClick={(e) => { e.stopPropagation(); onUpdate({ color: c }) }}
              title={`Renk: ${c}`}
            />
          ))}
          <button
            className={`note-pin ${note.pinned ? 'pinned' : ''}`}
            onClick={(e) => { e.stopPropagation(); onUpdate({ pinned: !note.pinned }) }}
            title={note.pinned ? 'Sabitlemeyi kaldır' : 'Sabitle'}
          >
            📌
          </button>
          <button
            className="note-delete"
            onClick={(e) => { e.stopPropagation(); onDelete() }}
            title="Notu sil"
          >
            ×
          </button>
        </div>
      </div>

      <textarea
        value={note.content}
        placeholder="Not yaz..."
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
        onChange={(e) => onUpdate({ content: e.target.value })}
        onMouseDown={(e) => e.stopPropagation()}
        style={{ cursor: editing ? 'text' : 'default' }}
      />

      {/* ── Kıvrık köşe ── */}
      <div
        className="note-curl"
        onClick={handleCurlClick}
        title={isMin ? 'Büyüt' : 'Küçült'}
      />

      {/* ── Küçültülmüş önizleme ── */}
      {isMin && hoverPreview && (
        <div
          className="note-preview"
          style={{ background: note.color, width: note.width, height: note.height }}
        >
          {note.content
            ? <p>{note.content}</p>
            : <p className="note-preview-empty">Boş not</p>
          }
        </div>
      )}

      {/* ── Bilgi tooltip'i ── */}
      {!isMin && showTooltip && (
        <div className="note-tooltip">
          <div className="tooltip-row">
            <span className="tooltip-icon">📅</span>
            <div>
              <div className="tooltip-label">Oluşturulma</div>
              <div className="tooltip-value">{formatDate(createdAt)}</div>
            </div>
          </div>
          <div className="tooltip-row">
            <span className="tooltip-icon">✏️</span>
            <div>
              <div className="tooltip-label">Son düzenleme</div>
              <div className="tooltip-value">{formatDate(updatedAt)}</div>
            </div>
          </div>
          {username && (
            <div className="tooltip-row">
              <span className="tooltip-icon">👤</span>
              <div>
                <div className="tooltip-label">Kullanıcı</div>
                <div className="tooltip-value">{username}</div>
              </div>
            </div>
          )}
          <div className="tooltip-divider" />
          <div className="tooltip-stats">
            <div className="tooltip-stat">
              <span className="tooltip-stat-num">{words}</span>
              <span className="tooltip-stat-lbl">kelime</span>
            </div>
            <div className="tooltip-stat-sep" />
            <div className="tooltip-stat">
              <span className="tooltip-stat-num">{chars}</span>
              <span className="tooltip-stat-lbl">karakter</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
