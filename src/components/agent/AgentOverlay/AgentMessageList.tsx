'use client'

import { useEffect, useRef } from 'react'
import { RedoIcon, SpinnerIcon } from '@/components/ui/icons'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { AgentMessage } from '../../../atoms/agentAtom'
import { Button } from '@/components/ui/button'

// Stands in for the reply while the server prepares the edits.
export const TAILORING_MESSAGE = 'Tailoring your resume'

interface AgentMessageListProps {
  messages: AgentMessage[]
  isStreaming: boolean
  onRetry?: () => void
}

export function AgentMessageList({
  messages,
  isStreaming,
  onRetry
}: AgentMessageListProps) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const initialScrollDoneRef = useRef(false)

  useEffect(() => {
    if (messages.length === 0) {
      initialScrollDoneRef.current = false
      return
    }
    const behavior = initialScrollDoneRef.current ? 'smooth' : 'instant'
    initialScrollDoneRef.current = true
    bottomRef.current?.scrollIntoView({ behavior })
  }, [messages])

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-1 px-4 text-center">
        <p className="text-sm font-medium text-white">
          Ask anything about your resume
        </p>
        <p className="max-w-xs text-xs text-slate-400">
          Pick a mode below. Chat and Feedback only talk; Tailoring suggests
          edits you can keep or restore.
        </p>
      </div>
    )
  }

  const isWaiting = ({ content }: AgentMessage) =>
    isStreaming && (content === '' || content === TAILORING_MESSAGE)

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6">
      <div className="flex flex-col gap-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'max-w-[85%] whitespace-pre-wrap rounded-app-card bg-app-control px-3.5 py-2 text-white'
                  : 'w-full text-slate-200'
              }`}
            >
              {msg.role === 'assistant' ? (
                <>
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ children }) => (
                        <p className="mb-2 last:mb-0">{children}</p>
                      ),
                      ul: ({ children }) => (
                        <ul className="mb-2 ml-4 list-disc">{children}</ul>
                      ),
                      ol: ({ children }) => (
                        <ol className="mb-2 ml-4 list-decimal">{children}</ol>
                      ),
                      li: ({ children }) => (
                        <li className="mb-0.5">{children}</li>
                      ),
                      strong: ({ children }) => (
                        <strong className="font-semibold text-white">
                          {children}
                        </strong>
                      ),
                      em: ({ children }) => (
                        <em className="italic">{children}</em>
                      ),
                      h1: ({ children }) => (
                        <h1 className="mb-2 text-base font-bold text-white">
                          {children}
                        </h1>
                      ),
                      h2: ({ children }) => (
                        <h2 className="mb-1.5 text-sm font-bold text-white">
                          {children}
                        </h2>
                      ),
                      h3: ({ children }) => (
                        <h3 className="mb-1 text-sm font-semibold text-white">
                          {children}
                        </h3>
                      ),
                      code: ({ children }) => (
                        <code className="rounded-app-small bg-app-controlHover px-1 font-mono text-xs">
                          {children}
                        </code>
                      ),
                      pre: ({ children }) => (
                        <pre className="mb-2 overflow-x-auto rounded-app-small bg-app-controlHover p-2 font-mono text-xs">
                          {children}
                        </pre>
                      )
                    }}
                  >
                    {isWaiting(msg) ? '' : msg.content}
                  </ReactMarkdown>
                  {isWaiting(msg) && (
                    <span className="flex items-center gap-2">
                      <SpinnerIcon
                        size={16}
                        aria-hidden="true"
                        className="animate-spin text-slate-400"
                      />
                      {msg.content || <span className="sr-only">Loading</span>}
                    </span>
                  )}
                  {msg.error && onRetry && (
                    <Button
                      onClick={onRetry}
                      variant="secondary"
                      size="sm"
                      className="mt-2"
                    >
                      <RedoIcon />
                      Retry
                    </Button>
                  )}
                </>
              ) : (
                msg.content
              )}
            </div>
          </div>
        ))}
      </div>
      <div ref={bottomRef} />
    </div>
  )
}
