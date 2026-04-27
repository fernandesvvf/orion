'use client'

import { useState, useRef, useEffect } from 'react'
import { ArrowUp, ShieldAlert, Sparkles, AlertTriangle, WifiOff, RefreshCw } from 'lucide-react'
import { useAskAgent } from '@/hooks/use-ask-agent'
import { useConversationStore } from '@/store/conversation.store'
import { cn } from '@/lib/utils'

const SUGGESTED = [
  'Qual o ranking completo de receita por região em 2025?',
  'Quais equipes não atingiram a meta no Q1/2025?',
  'Qual canal de vendas gerou mais receita em 2025?',
  'Mostre o top 3 vendedores por receita em 2025',
]

function OrionAvatar() {
  return (
    <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#3a2e28] border border-[#c9956b]/30">
      <Sparkles className="h-3.5 w-3.5 text-[#c9956b]" />
    </div>
  )
}

export function ChatPanel() {
  const [input, setInput] = useState('')
  const { ask, isLoading } = useAskAgent()
  const { messages, addMessage, selectedIndex, selectMessage } = useConversationStore()
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  function autoResize() {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }

  async function handleSubmit(question: string) {
    if (!question.trim() || isLoading) return
    setInput('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    addMessage({ role: 'user', content: question })
    await ask(question)
  }

  return (
    <div className="flex flex-1 flex-col bg-background">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-6">
            <h2 className="text-2xl font-semibold text-foreground mb-6">Como posso ajudar?</h2>
            <div className="grid grid-cols-2 gap-2 w-full max-w-lg">
              {SUGGESTED.map((q) => (
                <button
                  key={q}
                  onClick={() => handleSubmit(q)}
                  className="rounded-2xl border border-border bg-card px-4 py-3 text-left text-sm text-foreground transition-colors hover:bg-muted hover:border-border/80"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-2xl flex flex-col gap-6 px-4 py-6">
            {messages.map((msg, i) => (
              <div key={i}>
                {msg.role === 'user' ? (
                  <div className="flex justify-end">
                    <div className="max-w-[80%] rounded-3xl px-5 py-3 text-sm leading-relaxed"
                      style={{ background: 'hsl(var(--user-bubble))', color: 'hsl(var(--user-bubble-fg))' }}>
                      {msg.content}
                    </div>
                  </div>
                ) : msg.error ? (
                  /* Erro states */
                  <div
                    className={cn(
                      'flex gap-3 items-start rounded-xl p-2 -m-1 transition-colors',
                      msg.error.type === 'network' && 'border border-dashed border-red-300/40 bg-red-500/5',
                      msg.error.type === 'agent' && 'border border-dashed border-amber-300/40 bg-amber-500/5',
                    )}
                    onClick={() => selectMessage(i)}
                  >
                    <OrionAvatar />
                    <div className="flex-1 min-w-0 pt-0.5">
                      {msg.error.type === 'network' ? (
                        <div className="flex items-start gap-2 text-sm text-red-600">
                          <WifiOff className="h-4 w-4 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium">Erro de conexão</p>
                            <p className="text-red-500/80 mt-0.5">{msg.content}</p>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleSubmit(msg.content) }}
                              className="mt-2 inline-flex items-center gap-1 rounded-full border border-red-300/40 bg-card px-3 py-1 text-xs text-red-600 hover:bg-red-500/10 transition-colors"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Tentar novamente
                            </button>
                          </div>
                        </div>
                      ) : msg.error.type === 'agent' ? (
                        <div className="flex items-start gap-2 text-sm text-amber-600">
                          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium">Erro ao processar</p>
                            <p className="text-amber-500/80 mt-0.5">{msg.content}</p>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleSubmit(msg.content) }}
                              className="mt-2 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-card px-3 py-1 text-xs text-amber-600 hover:bg-amber-500/10 transition-colors"
                            >
                              <RefreshCw className="h-3 w-3" />
                              Tentar novamente
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div
                    className={cn(
                      'flex gap-3 items-start cursor-pointer rounded-xl p-1 -m-1 transition-colors',
                      selectedIndex === i ? 'bg-white/5' : 'hover:bg-white/[0.03]',
                    )}
                    onClick={() => selectMessage(i)}
                  >
                    <OrionAvatar />
                    <div className="flex-1 min-w-0 pt-0.5">
                      {msg.response?.blocked ? (
                        <div className="flex items-start gap-2 text-sm rounded-lg border border-amber-300/30 bg-amber-500/5 px-3 py-2 text-amber-700">
                          <ShieldAlert className="h-4 w-4 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="font-medium">Pergunta bloqueada</p>
                            <p className="mt-0.5 text-amber-600/80">
                              {msg.response.blockReason ?? 'Sua pergunta está fora do escopo de vendas que posso ajudar.'}
                            </p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="text-sm leading-relaxed text-foreground">{msg.content}</p>
                          {msg.response?.followUpQuestions && msg.response.followUpQuestions.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-2">
                              {msg.response.followUpQuestions.map((q, qi) => (
                                <button
                                  key={qi}
                                  onClick={() => handleSubmit(q)}
                                  className="rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                                >
                                  {q}
                                </button>
                              ))}
                            </div>
                          )}
                          <div className="mt-2 flex items-center gap-1 opacity-30">
                            <Sparkles className="h-2.5 w-2.5 text-[#c9956b]" />
                            <span className="text-[10px] text-muted-foreground">Gerado por Orion AI</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 items-start">
                <OrionAvatar />
                <div className="pt-2 flex gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/40 [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/40 [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/40 [animation-delay:300ms]" />
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="pb-6 px-4">
        <div className="mx-auto w-full max-w-2xl">
          <div className="flex items-end gap-2 rounded-3xl border border-border bg-card px-4 py-3 shadow-sm focus-within:border-foreground/20 focus-within:shadow-md transition-all">
            <textarea
              ref={textareaRef}
              value={input}
              rows={1}
              onChange={(e) => { setInput(e.target.value); autoResize() }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit(input)
                }
              }}
              placeholder="Pergunte sobre seus dados de vendas..."
              disabled={isLoading}
              className="flex-1 resize-none bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-50 leading-relaxed"
              style={{ minHeight: '24px' }}
            />
            <button
              onClick={() => handleSubmit(input)}
              disabled={!input.trim() || isLoading}
              className={cn(
                'flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full transition-all',
                input.trim() && !isLoading
                  ? 'bg-foreground text-background hover:opacity-80'
                  : 'bg-muted text-muted-foreground cursor-not-allowed',
              )}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted-foreground/60">
            Orion pode cometer erros. Verifique informações importantes.
          </p>
        </div>
      </div>
    </div>
  )
}
