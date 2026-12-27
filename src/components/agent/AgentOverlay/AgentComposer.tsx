'use client'

import { useRef, useEffect, useCallback } from 'react'
import { useAtom, useAtomValue } from 'jotai'
import { formDataAtom } from '../../../atoms/formData'
import { agentMessagesAtom } from '../../../atoms/agentAtom'
import { agentWarnings } from '../../../lib/agentLimits'
import {
  ArrowUpIcon,
  ChatIcon,
  CheckIcon,
  ChevronDownIcon,
  FeedbackIcon,
  WandIcon,
  type AppIcon
} from '@/components/ui/icons'
import {
  agentDraftAtom,
  agentModeAtom,
  agentIsStreamingAtom,
  AGENT_MODES,
  type AgentMode
} from '../../../atoms/agentAtom'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

const MODE_ICONS: Record<AgentMode, AppIcon> = {
  Chat: ChatIcon,
  Feedback: FeedbackIcon,
  Tailoring: WandIcon
}

const MODE_PLACEHOLDERS: Record<AgentMode, string> = {
  Chat: 'Ask anything about your resume…',
  Feedback: 'Ask for feedback on a section or the whole resume…',
  Tailoring: 'Describe the role — the agent will tailor your resume…'
}

interface AgentComposerProps {
  onSend: (text: string) => void
}

export function AgentComposer({ onSend }: AgentComposerProps) {
  const [mode, setMode] = useAtom(agentModeAtom)
  const isStreaming = useAtomValue(agentIsStreamingAtom)
  const [text, setText] = useAtom(agentDraftAtom)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const ActiveIcon = MODE_ICONS[mode]
  const placeholder = MODE_PLACEHOLDERS[mode]

  const resume = useAtomValue(formDataAtom)
  const messages = useAtomValue(agentMessagesAtom)
  const { warnings, blocked } = agentWarnings(resume ?? {}, messages, text)
  const canSend = text.trim().length > 0 && !isStreaming && !blocked

  // Auto-focus on mount (when overlay opens)
  useEffect(() => {
    const id = setTimeout(() => textareaRef.current?.focus(), 50)
    return () => clearTimeout(id)
  }, [])

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [text])

  // Shift+Tab to cycle modes
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.shiftKey && e.key === 'Tab') {
        e.preventDefault()
        setMode((prev) => {
          const idx = AGENT_MODES.indexOf(prev)
          return AGENT_MODES[(idx + 1) % AGENT_MODES.length]
        })
      }
    },
    [setMode]
  )

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  function submit() {
    if (!canSend) return
    onSend(text.trim())
    setText('')
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="shrink-0 p-4">
      {warnings.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          id="agent-limits"
          className={`mb-3 space-y-1 text-xs ${blocked ? 'text-red-400' : 'text-amber-300'}`}
        >
          {warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-3 rounded-app-card bg-app-control px-4 pb-3 pt-3.5 transition-shadow duration-200 focus-within:ring-2 focus-within:ring-ring">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleTextareaKeyDown}
          aria-label="Message"
          aria-describedby={warnings.length ? 'agent-limits' : undefined}
          aria-invalid={blocked}
          placeholder={placeholder}
          disabled={isStreaming}
          className="w-full resize-none bg-transparent text-base text-white placeholder:text-slate-400 focus:outline-none disabled:opacity-50 sm:text-sm"
          style={{ maxHeight: '12rem' }}
        />

        <div className="flex items-center justify-between">
          {/* Mode dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="group -ml-2 hover:bg-app-controlHover"
              >
                <ActiveIcon />
                {mode}
                <ChevronDownIcon className="transition-transform duration-200 ease-smooth group-data-[state=open]:rotate-180 motion-reduce:transition-none" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start">
              {AGENT_MODES.map((m) => {
                const Icon = MODE_ICONS[m]
                return (
                  <DropdownMenuItem key={m} onClick={() => setMode(m)}>
                    <Icon />
                    {m}
                    {m === mode && <CheckIcon className="ml-auto" />}
                  </DropdownMenuItem>
                )
              })}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Send button */}
          <Button
            aria-label="Send message"
            onClick={submit}
            disabled={!canSend}
            size="icon"
          >
            <ArrowUpIcon weight="bold" />
          </Button>
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-slate-400">
        Shift+Tab to cycle modes · Enter to send · Shift+Enter for newline
      </p>
    </div>
  )
}
