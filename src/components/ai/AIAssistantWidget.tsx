import { useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Database,
  GripVertical,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { useProducts } from '../../hooks/useQueries';
import { useCartStore } from '../../store/useCartStore';
import { useToast } from '../../context/ToastContext';
import { runShoppingAgent, type AgentMessage } from '../../lib/aiAgent';
import { cn, formatCurrency } from '../../lib/utils';

const STARTER_PROMPTS = [
  'Organic under $5',
  'Ingredients for pasta',
  'Promo codes',
  "What's in my cart?",
];

const WELCOME_MESSAGE: AgentMessage = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi! I'm **FreshAI**, your RAG-powered grocery assistant. I search our live 100-product catalog and store policies to help you find deals, build meal bundles, apply promo codes, or add items right to your cart.",
  timestamp: new Date().toISOString(),
};

const AI_POS_KEY = 'freshcart_ai_pos_v1';

interface Position {
  x: number;
  y: number;
}

function clampPosition(pos: Position, width: number, height: number): Position {
  const maxX = Math.max(8, window.innerWidth - width - 8);
  const maxY = Math.max(8, window.innerHeight - height - 8);
  return {
    x: Math.min(Math.max(8, pos.x), maxX),
    y: Math.min(Math.max(8, pos.y), maxY),
  };
}

function loadSavedPosition(): Position | null {
  try {
    const raw = localStorage.getItem(AI_POS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Position;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function AIAssistantWidget() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { data: products = [] } = useProducts();

  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const applyPromo = useCartStore((s) => s.applyPromo);
  const clearCart = useCartStore((s) => s.clearCart);
  const getSubtotal = useCartStore((s) => s.getSubtotal);
  const getTotal = useCartStore((s) => s.getTotal);
  const promoCode = useCartStore((s) => s.promoCode);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [messages, setMessages] = useState<AgentMessage[]>([WELCOME_MESSAGE]);
  const [expandedSourcesId, setExpandedSourcesId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Draggable position state (persisted in localStorage, clamped to viewport)
  const [position, setPosition] = useState<Position | null>(loadSavedPosition);
  const [isDragging, setIsDragging] = useState(false);
  const widgetRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const startDrag = (e: ReactPointerEvent<HTMLElement>) => {
    // Don't start dragging when clicking close/action buttons inside the header
    if ((e.target as HTMLElement).closest('button[data-no-drag="true"]')) return;
    const el = widgetRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
    };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onDragMove = (e: ReactPointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    const el = widgetRef.current;
    if (!drag || !el) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      drag.moved = true;
    }

    const next = clampPosition(
      { x: drag.origX + dx, y: drag.origY + dy },
      el.offsetWidth,
      el.offsetHeight
    );
    setPosition(next);
  };

  const endDrag = () => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const wasClick = !drag.moved;
    dragStateRef.current = null;
    setIsDragging(false);

    if (!wasClick && position) {
      try {
        localStorage.setItem(AI_POS_KEY, JSON.stringify(position));
      } catch {
        // ignore storage errors
      }
    }
    return wasClick;
  };

  // Keep widget inside viewport on window resize or open/close size change
  useEffect(() => {
    const clamp = () => {
      const el = widgetRef.current;
      if (!el) return;
      setPosition((prev) =>
        prev ? clampPosition(prev, el.offsetWidth, el.offsetHeight) : null
      );
    };
    clamp();
    window.addEventListener('resize', clamp);
    return () => window.removeEventListener('resize', clamp);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, thinking, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || thinking) return;

    const userMsg: AgentMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setThinking(true);

    try {
      const reply = await runShoppingAgent(trimmed, {
        products,
        cartCount: items.reduce((sum, i) => sum + i.quantity, 0),
        cartSubtotal: getSubtotal(),
        cartTotal: getTotal(),
        promoCode,
        onAddToCart: (product) => {
          addItem(product, 1);
          showToast({
            variant: 'success',
            title: 'Added by FreshAI',
            description: product.name,
          });
        },
        onApplyPromo: applyPromo,
        onClearCart: clearCart,
      });

      setMessages((prev) => [
        ...prev,
        {
          ...reply,
          id: `a-${Date.now()}`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setThinking(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  // Safe JSX formatter for **bold** markdown with zero dangerouslySetInnerHTML
  const renderMarkdownLite = (text: string) =>
    text.split('\n').map((line, i) => (
      <p key={i} className={i > 0 ? 'mt-1' : undefined}>
        {line.split(/(\*\*.*?\*\*)/g).map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={idx}>{part.slice(2, -2)}</strong>
          ) : (
            <span key={idx}>{part}</span>
          )
        )}
      </p>
    ));

  const positionStyle = position
    ? { left: `${position.x}px`, top: `${position.y}px`, bottom: 'auto', right: 'auto' }
    : undefined;

  return (
    <>
      {/* Draggable Floating AI trigger button */}
      {!open && (
        <div
          ref={widgetRef}
          style={positionStyle}
          onPointerDown={startDrag}
          onPointerMove={onDragMove}
          onPointerUp={() => {
            const wasClick = endDrag();
            if (wasClick) setOpen(true);
          }}
          className={cn(
            'fixed z-40 touch-none select-none',
            !position && 'bottom-5 left-5',
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          )}
        >
          <button
            type="button"
            aria-label="Open or drag FreshAI shopping assistant"
            title="Click to chat • Drag to move anywhere"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3 text-sm font-bold text-white shadow-xl transition-shadow duration-200 hover:shadow-2xl"
          >
            <GripVertical className="h-3.5 w-3.5 opacity-70" />
            <Sparkles className="h-4 w-4 text-amber-300" />
            <span>Ask FreshAI</span>
          </button>
        </div>
      )}

      {/* Draggable AI Chat Panel */}
      {open && (
        <div
          ref={widgetRef}
          style={positionStyle}
          role="dialog"
          aria-label="FreshAI Shopping Assistant"
          className={cn(
            'fixed z-50 flex h-[540px] max-h-[82vh] w-[calc(100%-2rem)] max-w-sm animate-[fadeInUp_0.25s_ease-out] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xl dark:border-stone-700 dark:bg-stone-900',
            !position && 'bottom-4 left-4 sm:bottom-5 sm:left-5'
          )}
        >
          {/* Draggable Header */}
          <div
            onPointerDown={startDrag}
            onPointerMove={onDragMove}
            onPointerUp={() => endDrag()}
            title="Drag header to move FreshAI anywhere"
            className={cn(
              'flex touch-none select-none items-center justify-between bg-gradient-to-r from-emerald-700 to-teal-700 px-4 py-3.5 text-white',
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            )}
          >
            <div className="flex items-center gap-2">
              <GripVertical className="h-4 w-4 opacity-70" />
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-extrabold leading-tight">FreshAI Agent</p>
                <p className="flex items-center gap-1 text-[11px] text-emerald-100">
                  <Database className="h-3 w-3" />
                  RAG grounded • Drag to move
                </p>
              </div>
            </div>
            <button
              type="button"
              data-no-drag="true"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="rounded-lg p-1.5 text-emerald-100 transition-colors hover:bg-white/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-stone-50/70 p-3.5 dark:bg-stone-950/60">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm',
                      isUser
                        ? 'rounded-br-sm bg-emerald-600 text-white'
                        : 'rounded-bl-sm border border-stone-200 bg-white text-stone-800 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-100'
                    )}
                  >
                    {renderMarkdownLite(msg.content)}
                  </div>

                  {/* Inline RAG Product Recommendations */}
                  {msg.products && msg.products.length > 0 && (
                    <div className="mt-2 w-full space-y-1.5">
                      {msg.products.map((product) => (
                        <div
                          key={product.id}
                          className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white p-2 shadow-sm transition-colors hover:border-emerald-300 dark:border-stone-800 dark:bg-stone-900"
                        >
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-stone-900 dark:text-stone-100">
                              {product.name}
                            </p>
                            <p className="text-[11px] font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                              {formatCurrency(product.price)} • {product.unit}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              addItem(product, 1);
                              showToast({
                                variant: 'success',
                                title: 'Added to cart',
                                description: product.name,
                              });
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-50 px-2 text-[11px] font-bold text-emerald-700 transition-all hover:bg-emerald-600 hover:text-white active:scale-95 dark:bg-emerald-950/70 dark:text-emerald-300"
                          >
                            <Plus className="h-3 w-3" />
                            Add
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Agent Action Pills */}
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.actions.map((action, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (action.type === 'navigate' && action.to) {
                              navigate(action.to);
                              setOpen(false);
                            } else if (action.type === 'add_all' && action.products) {
                              action.products.forEach((p) => addItem(p, 1));
                              showToast({
                                variant: 'success',
                                title: 'Bundle added to cart!',
                                description: `${action.products.length} items added by FreshAI.`,
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 transition-all hover:bg-emerald-600 hover:text-white active:scale-95 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                        >
                          <ShoppingBag className="h-3 w-3" />
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Retrieved RAG Sources toggle */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSourcesId((prev) => (prev === msg.id ? null : msg.id))
                        }
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-400"
                      >
                        <Database className="h-2.5 w-2.5" />
                        {expandedSourcesId === msg.id
                          ? 'Hide RAG sources'
                          : `${msg.sources.length} RAG source${msg.sources.length === 1 ? '' : 's'} used`}
                      </button>

                      {expandedSourcesId === msg.id && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {msg.sources.map((src) => (
                            <span
                              key={src.chunk.id}
                              className="rounded-md border border-stone-200 bg-white px-1.5 py-0.5 text-[10px] text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                            >
                              {src.chunk.title} ({Math.round(src.score * 100)}%)
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {thinking && (
              <div className="flex items-center gap-2 rounded-2xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-stone-500 shadow-sm dark:border-stone-800 dark:bg-stone-900 dark:text-stone-400">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-emerald-600" />
                Searching catalog &amp; thinking…
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Starter prompt chips */}
          {messages.length <= 2 && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto border-t border-stone-100 bg-white px-3 py-2 dark:border-stone-800 dark:bg-stone-900">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="shrink-0 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-700 transition-colors hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-stone-200 bg-white p-3 dark:border-stone-800 dark:bg-stone-900"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for deals, recipes, or add items…"
              aria-label="Message FreshAI"
              className="h-9 flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3 text-xs text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:placeholder:text-stone-500 dark:focus:bg-stone-900"
            />
            <button
              type="submit"
              disabled={!input.trim() || thinking}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition-all hover:bg-emerald-700 active:scale-95 disabled:opacity-45"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
