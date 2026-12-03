import React, { useState } from 'react';
import { MessageSquare, Phone, Mail, MapPin, Send, CheckCircle2 } from 'lucide-react';
import { WHATSAPP_NUMBER } from '../utils/whatsapp';

export const ContactPage: React.FC = () => {
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="py-28 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 text-left">
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="font-montserrat text-xs font-bold text-[#FFC93C] uppercase tracking-widest block">
          REACH PERZAURA
        </span>
        <h1 className="font-montserrat text-4xl sm:text-5xl font-black text-[#d9dadc]">
          Get in Touch
        </h1>
        <p className="font-sans text-xs sm:text-sm text-[#a9acb2]">
          Fastest order confirmations & inquiries happen on WhatsApp.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        {/* WhatsApp Direct & Info */}
        <div className="space-y-6">
          <div className="bg-[#34373c] p-8 rounded-3xl border border-[#25D366]/40 space-y-4">
            <div className="flex items-center space-x-3 text-[#25D366]">
              <MessageSquare className="w-6 h-6" />
              <h3 className="font-montserrat text-lg font-bold uppercase text-[#d9dadc]">
                Instant WhatsApp Line
              </h3>
            </div>
            <p className="font-sans text-xs text-[#a9acb2] leading-relaxed">
              Skip email wait times. Message our Colombo concierge directly for instant order tracking, payment links, and scent recommendations.
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hello PERZAURA! I would like to get in touch.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-full py-3.5 rounded-xl bg-[#25D366] text-[#2b2d31] font-montserrat font-bold text-xs uppercase tracking-wider shadow-lg"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              <span>Open WhatsApp Chat</span>
            </a>
          </div>

          <div className="bg-[#34373c] p-8 rounded-3xl border border-white/10 space-y-4 text-xs font-sans text-[#a9acb2]">
            <div className="flex items-center space-x-3">
              <MapPin className="w-4 h-4 text-[#FFC93C]" />
              <span><strong>Location:</strong> Colombo, Sri Lanka</span>
            </div>
            <div className="flex items-center space-x-3">
              <Mail className="w-4 h-4 text-[#FFC93C]" />
              <span><strong>Email:</strong> drops@perzaura.lk</span>
            </div>
            <div className="flex items-center space-x-3">
              <Phone className="w-4 h-4 text-[#FFC93C]" />
              <span><strong>WhatsApp Hotline:</strong> +94 78 563 7189</span>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-[#34373c] p-8 rounded-3xl border border-white/10 space-y-6">
          <h3 className="font-montserrat text-xl font-bold text-[#d9dadc]">
            Send Message
          </h3>

          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-sans text-[11px] font-semibold text-[#d9dadc] uppercase tracking-wider mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Kavinda Perera"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-[#2b2d31] border border-white/20 rounded-xl px-4 py-3 text-xs text-[#d9dadc] focus:border-[#FFC93C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-sans text-[11px] font-semibold text-[#d9dadc] uppercase tracking-wider mb-1">
                  Email or WhatsApp Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="077 123 4567 or email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-[#2b2d31] border border-white/20 rounded-xl px-4 py-3 text-xs text-[#d9dadc] focus:border-[#FFC93C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-sans text-[11px] font-semibold text-[#d9dadc] uppercase tracking-wider mb-1">
                  Message
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="How can we help?"
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full bg-[#2b2d31] border border-white/20 rounded-xl px-4 py-3 text-xs text-[#d9dadc] focus:border-[#FFC93C] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#FFC93C] hover:bg-[#FFC93C] text-[#2b2d31] font-montserrat font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2"
              >
                <Send className="w-4 h-4" />
                <span>Submit Message</span>
              </button>
            </form>
          ) : (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#25D366] mx-auto" />
              <h4 className="font-montserrat text-lg font-bold text-[#d9dadc]">
                Message Received!
              </h4>
              <p className="font-sans text-xs text-[#a9acb2]">
                We will reply shortly to {formData.email}.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
