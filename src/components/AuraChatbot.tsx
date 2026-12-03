import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  X,
  RotateCcw,
  ShoppingBag,
  ChevronRight,
  MessageCircle
} from 'lucide-react';
import { Fragrance, OccasionCategory, StoreSettings, VolumeSize } from '../types';
import {
  WHATSAPP_NUMBER,
  WHATSAPP_DISPLAY,
  getFirstOrderableSize,
  isSizeOrderable
} from '../utils/whatsapp';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedProducts?: Fragrance[];
}

interface AuraChatbotProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen: () => void;
  fragrances: Fragrance[];
  occasions?: OccasionCategory[];
  storeSettings?: StoreSettings;
  onAddToCart: (fragrance: Fragrance, volume: VolumeSize) => void;
  onSelectFragrance: (fragrance: Fragrance) => void;
}

const QUICK_PROMPTS = [
  {
    label: 'Browse Z Collection',
    query: 'Can you summarize the Z10–Z19 fragrances by gender so I can pick one?'
  },
  {
    label: 'Compare 10ml / 30ml / 50ml',
    query: 'How do the 10ml, 30ml, and 50ml PERZAURA bottle sizes and prices compare?'
  },
  {
    label: 'Delivery & Payment',
    query: 'What are the Sri Lanka delivery fees, timelines, and payment methods?'
  },
  {
    label: 'Order Assistance',
    query: 'I need help or an exchange with an order.'
  }
];

export const AuraChatbot: React.FC<AuraChatbotProps> = ({
  isOpen,
  onClose,
  onOpen,
  fragrances,
  occasions = [],
  storeSettings,
  onAddToCart,
  onSelectFragrance
}) => {
  const whatsappNumber = (storeSettings?.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, '');
  const whatsappDisplay = storeSettings?.whatsappDisplay || WHATSAPP_DISPLAY;

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-1',
      role: 'assistant',
      content: `Welcome to **PERZAURA**.\n\nOur **Z Collection (Z10–Z19)** features Extrait de Parfum creations in **10 ml**, **30 ml**, and **50 ml** bottles.\n\nHow may I assist with bottle selection, pricing, Sri Lanka delivery, or your order today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 180);
    }
  }, [isOpen, messages]);

  const detectFragrancesInText = (text: string): Fragrance[] => {
    const matched: Fragrance[] = [];
    const lower = text.toLowerCase();
    fragrances
      .filter((f) => !f.isInactive)
      .forEach((f) => {
        const zCode = (f.editionNumber || f.batch || '').toLowerCase();
        const name = f.name.toLowerCase();
        const brand = (f.brand || '').toLowerCase();
        if (
          (zCode && lower.includes(zCode)) ||
          lower.includes(name) ||
          (brand.length > 3 && lower.includes(brand))
        ) {
          if (!matched.some((m) => m.id === f.id)) {
            matched.push(f);
          }
        }
      });
    return matched.slice(0, 2);
  };

  const buildLocalConciergeReply = (queryText: string): string => {
    const q = queryText.toLowerCase();
    const active = fragrances.filter((f) => !f.isInactive);
    const codLimit = Number(storeSettings?.codMaxSubtotalLKR ?? 2500);
    const colomboFee = Number(storeSettings?.colomboFeeLKR ?? 350);
    const colomboSuburbsFee = Number(storeSettings?.colomboSuburbsFeeLKR ?? 425);
    const islandwideFee = Number(storeSettings?.islandwideFeeLKR ?? 500);
    const colomboTime = storeSettings?.colomboTimeline || '1–2 working days';
    const colomboSuburbsTime = storeSettings?.colomboSuburbsTimeline || colomboTime;
    const islandwideTime = storeSettings?.islandwideTimeline || '2–4 working days';
    const exchangeSummary =
      storeSettings?.exchangePolicySummary ||
      'Opened or used perfumes cannot be returned or exchanged. Unopened perfumes in original sealed packaging may be exchanged or returned within 7 days.';

    const matchedProduct = active.find((f) => {
      const code = (f.editionNumber || f.batch || '').toLowerCase();
      return (code && q.includes(code)) || q.includes(f.name.toLowerCase());
    });

    if (matchedProduct) {
      const code = matchedProduct.editionNumber || matchedProduct.batch;
      const notesAvailable = Boolean(matchedProduct.notes?.published && matchedProduct.notes);
      const noteParts: string[] = [];
      if (notesAvailable) {
        if (matchedProduct.notes.top?.length) noteParts.push(`Top: ${matchedProduct.notes.top.join(', ')}`);
        if (matchedProduct.notes.heart?.length) noteParts.push(`Heart: ${matchedProduct.notes.heart.join(', ')}`);
        if (matchedProduct.notes.base?.length) noteParts.push(`Base: ${matchedProduct.notes.base.join(', ')}`);
      }
      return (
        `**${code} — ${matchedProduct.name}** (${matchedProduct.gender || 'Unisex'}, Extrait de Parfum)\n` +
        `- **10 ml Pocket**: Rs. ${(matchedProduct.prices?.['10ml'] ?? 2000).toLocaleString()}\n` +
        `- **30 ml Signature**: Rs. ${(matchedProduct.prices?.['30ml'] ?? 4200).toLocaleString()}\n` +
        `- **50 ml Grand**: Rs. ${(matchedProduct.prices?.['50ml'] ?? 6000).toLocaleString()}\n` +
        (noteParts.length > 0 ? `- **Notes**: ${noteParts.join(' · ')}\n` : '') +
        `\nYou can select your bottle size below or confirm directly via WhatsApp at **${whatsappDisplay}**.`
      );
    }

    if (
      q.includes('delivery') ||
      q.includes('payment') ||
      q.includes('cod') ||
      q.includes('fee') ||
      q.includes('cash') ||
      q.includes('colombo')
    ) {
      return (
        `Here are our Sri Lanka delivery and payment details:\n` +
        `- **Colombo 1–15**: ${colomboTime} (Rs. ${colomboFee.toLocaleString()})\n` +
        `- **Colombo Suburbs**: ${colomboSuburbsTime} (Rs. ${colomboSuburbsFee.toLocaleString()})\n` +
        `- **Outstation / Islandwide**: ${islandwideTime} (Rs. ${islandwideFee.toLocaleString()})\n` +
        `- **Payment**: Bank Transfer is available for all orders. Cash on Delivery is available strictly for orders up to Rs. ${codLimit.toLocaleString()}.\n` +
        `- **WhatsApp Care**: **${whatsappDisplay}**`
      );
    }

    if (
      q.includes('complaint') ||
      q.includes('issue') ||
      q.includes('exchange') ||
      q.includes('return') ||
      q.includes('help') ||
      q.includes('assist')
    ) {
      return (
        `${exchangeSummary}\n\n` +
        `Please message our client care team on WhatsApp at **${whatsappDisplay}**—we aim to respond within 30 minutes.`
      );
    }

    if (q.includes('10') || q.includes('30') || q.includes('50') || q.includes('size') || q.includes('bottle')) {
      return (
        `Our **Z Collection** is poured in three **Extrait de Parfum** sizes using imported German perfume oils:\n` +
        `- **10 ml — Pocket** (*Try a new aura*): From Rs. 2,000 (150+ sprays)\n` +
        `- **30 ml — Signature** (*Everyday signature wear*): From Rs. 3,000 (300+ sprays)\n` +
        `- **50 ml — Grand** (*For making it your signature*): From Rs. 4,000 (500+ sprays)`
      );
    }

    const byGender = (g: string) =>
      active
        .filter((f) => (f.gender || '').toLowerCase() === g)
        .map((f) => `**${f.editionNumber || f.batch}** ${f.name}`)
        .join(', ');

    return (
      `Welcome to the **PERZAURA Z Collection**:\n` +
      (byGender('male') ? `- **Male**: ${byGender('male')}\n` : '') +
      (byGender('feminine') ? `- **Feminine**: ${byGender('feminine')}\n` : '') +
      (byGender('unisex') ? `- **Unisex**: ${byGender('unisex')}\n` : '') +
      `\nCash on Delivery is available up to Rs. ${codLimit.toLocaleString()}, and Bank Transfer is available for all orders via WhatsApp **${whatsappDisplay}**.`
    );
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInputValue('');
    setIsLoading(true);

    const isStaticPagesHost =
      typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io');

    try {
      if (isStaticPagesHost) {
        const localReply = buildLocalConciergeReply(text);
        const foundProducts = detectFragrancesInText(localReply);
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: localReply,
            suggestedProducts: foundProducts.length > 0 ? foundProducts : undefined,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
        return;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content
          })),
          catalogContext: fragrances
            .filter((f) => !f.isInactive)
            .map((f) => ({
              ...f,
              notes: f.notes?.published
                ? f.notes
                : { top: [], heart: [], base: [], published: false }
            })),
          occasionsContext: occasions.filter((o) => o.isActive),
          storeSettingsContext: storeSettings
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Static host fallback');
      }

      const data = await res.json();

      if (data.success && data.reply) {
        const foundProducts = detectFragrancesInText(data.reply);
        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${Date.now()}`,
            role: 'assistant',
            content: data.reply,
            suggestedProducts: foundProducts.length > 0 ? foundProducts : undefined,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        throw new Error(data.error || 'Failed to receive reply');
      }
    } catch {
      const localReply = buildLocalConciergeReply(text);
      const foundProducts = detectFragrancesInText(localReply);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: localReply,
          suggestedProducts: foundProducts.length > 0 ? foundProducts : undefined,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatInline = (lineText: string) => {
    const parts = lineText.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <strong key={i} className="text-[#FFFFFF] font-semibold">
          {part.slice(2, -2)}
        </strong>
      ) : (
        part
      )
    );
  };

  const renderMessageContent = (content: string) => {
    return content.split('\n').map((line, idx) => {
      if (!line.trim()) return <div key={idx} className="h-2" />;
      if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
        return (
          <div key={idx} className="flex items-start space-x-2 my-1">
            <span className="text-[#C5A059] text-xs mt-0.5">•</span>
            <span className="text-xs leading-relaxed text-[#A8AAB0]">
              {formatInline(line.trim().substring(2))}
            </span>
          </div>
        );
      }
      return (
        <p key={idx} className="text-xs leading-relaxed text-[#A8AAB0] my-1">
          {formatInline(line)}
        </p>
      );
    });
  };

  return (
    <>
      {/* Subtle Optional Floating Concierge Button */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-30">
          <button
            type="button"
            onClick={onOpen}
            aria-label="Open Aura Concierge"
            className="flex items-center space-x-2 px-3.5 py-2.5 rounded-xl bg-[#121214] hover:bg-[#0B0B0C] border border-[#26272B] hover:border-[#C5A059] text-[#FFFFFF] shadow-lg transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C5A059]" />
            <span className="font-sans-clean text-[11px] font-medium uppercase tracking-[0.14em] text-[#FFFFFF]">
              Aura Concierge
            </span>
          </button>
        </div>
      )}

      {/* Subtle Concierge Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Aura Concierge"
          className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 w-[calc(100vw-2rem)] sm:w-[390px] h-[530px] max-h-[82vh] bg-[#121214] text-[#F8F8F7] rounded-2xl border border-[#26272B] shadow-2xl flex flex-col overflow-hidden text-left"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#26272B] bg-[#0B0B0C]">
            <div className="flex items-center space-x-2.5">
              <Sparkles className="w-4 h-4 text-[#C5A059]" />
              <div>
                <h3 className="font-cinzel text-sm font-semibold text-[#FFFFFF]">
                  Aura Concierge
                </h3>
                <p className="font-sans-clean text-[10px] text-[#A8AAB0]">
                  PERZAURA Client Care
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1 text-[#A8AAB0]">
              <button
                type="button"
                onClick={() =>
                  setMessages([
                    {
                      id: 'welcome-reset',
                      role: 'assistant',
                      content: 'How may I assist you with the Z Collection or your order?',
                      timestamp: new Date().toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    }
                  ])
                }
                aria-label="Reset conversation"
                className="p-1.5 hover:text-[#C5A059] rounded-lg cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Aura Concierge"
                className="p-1.5 hover:text-[#C5A059] rounded-lg cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Thread */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] rounded-xl p-3 ${
                    msg.role === 'user'
                      ? 'bg-[#FFFFFF] text-[#0B0B0C] font-sans-clean text-xs font-medium'
                      : 'bg-[#0B0B0C] border border-[#26272B] text-[#F8F8F7]'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="text-xs leading-relaxed">{msg.content}</p>
                  ) : (
                    <div>{renderMessageContent(msg.content)}</div>
                  )}

                  {msg.suggestedProducts && msg.suggestedProducts.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#26272B] space-y-2">
                      {msg.suggestedProducts.map((p) => {
                        const firstVol = getFirstOrderableSize(p);
                        return (
                          <div
                            key={p.id}
                            className="flex items-center justify-between p-2 rounded-lg bg-[#121214] border border-[#26272B] gap-2"
                          >
                            <div className="min-w-0">
                              <span className="font-sans-clean text-[10px] text-[#C5A059] uppercase block">
                                {p.editionNumber || p.batch}
                              </span>
                              <h4 className="font-cinzel text-xs font-semibold text-[#FFFFFF] truncate">
                                {p.name}
                              </h4>
                            </div>
                            <div className="flex items-center space-x-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onSelectFragrance(p)}
                                className="px-2 py-1 text-[10px] font-sans-clean text-[#FFFFFF] bg-[#0B0B0C] hover:border-[#C5A059] border border-[#26272B] rounded cursor-pointer"
                              >
                                View
                              </button>
                              {firstVol && isSizeOrderable(p, firstVol) && (
                                <button
                                  type="button"
                                  onClick={() => onAddToCart(p, firstVol)}
                                  className="px-2 py-1 text-[10px] font-sans-clean font-semibold text-[#0B0B0C] bg-[#C5A059] hover:bg-[#D4B475] rounded cursor-pointer flex items-center gap-1"
                                >
                                  <ShoppingBag className="w-2.5 h-2.5" />
                                  <span>+{firstVol}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="text-xs text-[#A8AAB0] font-sans-clean">
                Composing response...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Prompts */}
          {messages.length <= 2 && (
            <div className="px-3 py-2 bg-[#0B0B0C] border-t border-[#26272B] flex gap-1.5 overflow-x-auto scrollbar-none">
              {QUICK_PROMPTS.map((qp, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSendMessage(qp.query)}
                  className="flex-shrink-0 px-2.5 py-1.5 rounded-lg bg-[#121214] hover:border-[#C5A059] border border-[#26272B] text-[10px] text-[#FFFFFF] cursor-pointer transition-colors"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          )}

          {/* Direct WhatsApp Bar */}
          <div className="px-3.5 py-2 bg-[#0B0B0C] border-t border-[#26272B] flex items-center justify-between text-[11px]">
            <span className="text-[#A8AAB0]">24/7 Care • Aim to respond &lt;30 min</span>
            <a
              href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
                'Hello PERZAURA, I would like assistance with an order.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#FFFFFF] hover:text-[#C5A059] font-medium flex items-center gap-1 transition-colors"
            >
              <MessageCircle className="w-3 h-3" />
              <span>WhatsApp</span>
              <ChevronRight className="w-3 h-3" />
            </a>
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-[#121214] border-t border-[#26272B] flex items-center space-x-2">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask about Z10–Z19 or delivery..."
              disabled={isLoading}
              aria-label="Message Aura Concierge"
              className="flex-1 bg-[#0B0B0C] border border-[#26272B] focus:border-[#C5A059] rounded-lg px-3 py-2 text-xs text-[#FFFFFF] placeholder-[#5C5F66] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleSendMessage()}
              disabled={!inputValue.trim() || isLoading}
              aria-label="Send message"
              className="p-2 rounded-lg bg-[#FFFFFF] hover:bg-[#F8F8F7] border border-transparent hover:border-[#C5A059] text-[#0B0B0C] disabled:opacity-40 cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
