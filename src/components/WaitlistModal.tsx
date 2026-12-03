import React, { useState, useEffect } from 'react';
import { X, Bell, CheckCircle2, Send, Sparkles } from 'lucide-react';

interface WaitlistModalProps {
  isOpen: boolean;
  editionName: string | null;
  onClose: () => void;
}

export const WaitlistModal: React.FC<WaitlistModalProps> = ({
  isOpen,
  editionName,
  onClose
}) => {
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email && !whatsapp) return;
    setSubmitted(true);
  };

  return (
    <div
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="fixed inset-0 z-50 bg-[#2b2d31]/90 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div className="relative w-full max-w-md bg-[#34373c] border border-[#FFC93C]/40 rounded-3xl p-8 shadow-2xl text-left space-y-6">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-[#2b2d31] text-[#a9acb2] hover:text-[#d9dadc] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {!submitted ? (
          <>
            <div className="space-y-2">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-[#FFC93C]/15 border border-[#FFC93C]">
                <Bell className="w-3.5 h-3.5 text-[#FFC93C]" />
                <span className="font-sans-clean text-[10px] tracking-[0.2em] uppercase text-[#FFC93C] font-bold">
                  DROP NOTIFICATION VAULT
                </span>
              </div>
              <h3 className="font-montserrat text-2xl font-extrabold text-[#d9dadc]">
                Join the Waitlist
              </h3>
              <p className="font-sans text-xs text-[#a9acb2] leading-relaxed">
                Be notified instantly when <strong className="text-[#FFC93C]">{editionName || 'next edition drop'}</strong> rests in stock. Micro-batches sell out within hours.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-sans text-[11px] font-semibold text-[#d9dadc] uppercase tracking-wider mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#2b2d31] border border-white/20 rounded-xl px-4 py-3 text-xs text-[#d9dadc] focus:border-[#FFC93C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-sans text-[11px] font-semibold text-[#d9dadc] uppercase tracking-wider mb-1">
                  WhatsApp Number (Sri Lanka)
                </label>
                <input
                  type="tel"
                  required
                  placeholder="077 123 4567"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  className="w-full bg-[#2b2d31] border border-white/20 rounded-xl px-4 py-3 text-xs text-[#d9dadc] focus:border-[#FFC93C] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#FFC93C] hover:bg-[#FFC93C] text-[#2b2d31] font-montserrat font-bold text-xs uppercase tracking-widest transition-all flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Get First Access Alert</span>
              </button>
            </form>
          </>
        ) : (
          <div className="py-8 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#25D366]/20 border border-[#25D366] flex items-center justify-center text-[#25D366] mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="font-montserrat text-2xl font-extrabold text-[#d9dadc]">
              You're on the list.
            </h3>
            <p className="font-montserrat text-sm font-semibold text-[#FFC93C]">
              "The drop is loading. You'll know first."
            </p>
            <p className="font-sans text-xs text-[#a9acb2]">
              We will send drop credentials directly to {email} & WhatsApp ({whatsapp}).
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
                setEmail('');
                setWhatsapp('');
                onClose();
              }}
              className="mt-4 px-6 py-2.5 rounded-xl bg-[#2b2d31] border border-white/20 text-[#d9dadc] font-montserrat text-xs uppercase tracking-wider"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
