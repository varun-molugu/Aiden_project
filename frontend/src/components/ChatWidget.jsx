import { useEffect, useRef, useState } from 'react'

import { askAssistant } from '../api/client.js'
import './ChatWidget.css'

const WELCOME = {
  id: 'welcome',
  role: 'assistant',
  text:
    "Hi! I'm your AI news assistant. Ask me anything about the latest stories — " +
    'for example, "What\'s the latest in technology?" or "Summarise today\'s sports news."',
  sources: [],
}

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
  </svg>
)

/**
 * Floating AI assistant: a fixed bottom-right launcher that opens a chat modal.
 * Sends questions to POST /chat/ask, renders user/assistant turns, the sources
 * the backend cites, a typing indicator, and supports Enter-to-send,
 * auto-scroll, clear, and close.
 *
 * @param {{ activeCategory?: string }} props - used to ground answers.
 */
export default function ChatWidget({ activeCategory }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([WELCOME])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const listRef = useRef(null)
  const inputRef = useRef(null)
  const abortRef = useRef(null)

  // Auto-scroll to the newest message whenever the conversation changes.
  useEffect(() => {
    if (!open) return
    const el = listRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, loading, open])

  // Focus the input when the modal opens; close on Escape.
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => inputRef.current?.focus(), 120)
      return () => clearTimeout(t)
    }
  }, [open])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && open) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  // Abort any in-flight request on unmount.
  useEffect(() => () => abortRef.current?.abort(), [])

  const sendMessage = async () => {
    const question = input.trim()
    if (!question || loading) return

    const userMsg = {
      id: `u-${messages.length}-${question.slice(0, 8)}`,
      role: 'user',
      text: question,
      sources: [],
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const payload = { question }
      // Ground the answer in the section the reader is currently browsing.
      if (activeCategory) payload.category = activeCategory

      const data = await askAssistant(payload, { signal: controller.signal })
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${prev.length}`,
          role: 'assistant',
          text: data.answer,
          sources: Array.isArray(data.sources) ? data.sources : [],
          provider: data.provider,
          model: data.model,
        },
      ])
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.name === 'AbortError') return
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${prev.length}`,
          role: 'assistant',
          isError: true,
          text:
            err?.message ||
            'Sorry — I could not reach the assistant. Please try again.',
          sources: [],
        },
      ])
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearConversation = () => {
    abortRef.current?.abort()
    setLoading(false)
    setMessages([WELCOME])
    inputRef.current?.focus()
  }

  return (
    <>
      <button
        type="button"
        className={`chat-fab ${open ? 'is-hidden' : ''}`}
        onClick={() => setOpen(true)}
        aria-label="Open AI news assistant"
      >
        <ChatIcon />
        <span className="chat-fab__pulse" aria-hidden="true" />
      </button>

      {open && (
        <div
          className="chat-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="AI News Assistant"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
        >
          <div className="chat-modal">
            <header className="chat-modal__header">
              <div className="chat-modal__heading">
                <span className="chat-modal__avatar" aria-hidden="true">
                  <ChatIcon />
                </span>
                <div>
                  <h2 className="chat-modal__title">AI News Assistant</h2>
                  <p className="chat-modal__subtitle">
                    {loading ? 'Searching latest news…' : 'Ask about current news'}
                  </p>
                </div>
              </div>
              <div className="chat-modal__controls">
                <button
                  type="button"
                  className="chat-modal__btn"
                  onClick={clearConversation}
                  title="Clear conversation"
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="chat-modal__btn chat-modal__btn--icon"
                  onClick={() => setOpen(false)}
                  aria-label="Close assistant"
                  title="Close"
                >
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="6" y1="6" x2="18" y2="18" />
                    <line x1="18" y1="6" x2="6" y2="18" />
                  </svg>
                </button>
              </div>
            </header>

            <div className="chat-modal__messages" ref={listRef}>
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-msg chat-msg--${msg.role} ${
                    msg.isError ? 'chat-msg--error' : ''
                  }`}
                >
                  <div className="chat-msg__bubble">
                    <p className="chat-msg__text">{msg.text}</p>

                    {msg.sources?.length > 0 && (
                      <div className="chat-msg__sources">
                        <span className="chat-msg__sources-label">Sources</span>
                        <ul>
                          {msg.sources.map((s, i) => (
                            <li key={`${msg.id}-src-${i}`}>
                              {s.url ? (
                                <a href={s.url} target="_blank" rel="noopener noreferrer">
                                  {s.title || s.source || s.url}
                                </a>
                              ) : (
                                <span>{s.title || s.source}</span>
                              )}
                              {s.source && s.title && (
                                <span className="chat-msg__source-name"> · {s.source}</span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="chat-msg chat-msg--assistant">
                  <div className="chat-msg__bubble chat-msg__bubble--typing">
                    <span className="chat-typing" aria-label="Assistant is typing">
                      <span />
                      <span />
                      <span />
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="chat-modal__composer">
              <input
                ref={inputRef}
                type="text"
                className="chat-modal__input"
                placeholder="Ask about the latest news…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                aria-label="Your question"
              />
              <button
                type="button"
                className="chat-modal__send"
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                aria-label="Send message"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="22" y1="2" x2="11" y2="13" />
                  <polygon points="22 2 15 22 11 13 2 9 22 2" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
