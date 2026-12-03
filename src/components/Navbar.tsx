import React, { useState, useEffect } from 'react';
import { ShoppingBag, Menu, X } from 'lucide-react';
import { PerzauraLogo } from './PerzauraLogo';
import { WHATSAPP_NUMBER } from '../utils/whatsapp';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  cartCount,
  onOpenCart
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'editions', label: 'Z Collection' },
    { id: 'about', label: 'About' },
    { id: 'journal', label: 'Journal' },
    { id: 'order-info', label: 'Order Information' }
  ];

  const handleNavClick = (id: string) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-colors duration-200 border-b border-[#26272B] ${
        scrolled ? 'bg-[#0B0B0C]/95 py-3' : 'bg-[#0B0B0C] py-4'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] rounded cursor-pointer flex-shrink-0"
          aria-label="PERZAURA Home"
        >
          <PerzauraLogo size="sm" showTagline={false} animateOnMount={true} />
        </button>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center space-x-7" aria-label="Main navigation">
          {navLinks.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`font-sans-clean text-[11px] font-medium tracking-[0.2em] uppercase transition-colors relative py-1.5 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] rounded-sm ${
                  isActive
                    ? 'text-[#FFFFFF]'
                    : 'text-[#A8AAB0] hover:text-[#FFFFFF]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-px bg-[#C5A059]" />
                )}
              </button>
            );
          })}

          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
              'Hello PERZAURA, I would like assistance placing an order.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-sans-clean text-[11px] font-medium tracking-[0.2em] uppercase text-[#A8AAB0] hover:text-[#FFFFFF] transition-colors py-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C5A059] rounded-sm"
          >
            WhatsApp
          </a>
        </nav>

        {/* Right Actions: Shopping Bag */}
        <div className="flex items-center space-x-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex items-center space-x-2 px-3.5 py-2 rounded-lg bg-[#121214] border border-[#26272B] text-[#FFFFFF] hover:border-[#C5A059] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label={`Open order bag (${cartCount} items)`}
          >
            <ShoppingBag className="w-4 h-4 text-[#FFFFFF]" />
            <span className="hidden sm:inline font-sans-clean text-[11px] font-medium uppercase tracking-[0.16em]">
              Order Bag
            </span>
            {cartCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#C5A059] text-[#0B0B0C] font-sans-clean font-bold text-[10px] leading-none tabular-nums">
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg border border-[#26272B] text-[#FFFFFF] hover:border-[#C5A059] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C5A059] cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#0B0B0C] border-t border-[#26272B] px-6 py-5 space-y-1">
          {navLinks.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavClick(link.id)}
                className={`block w-full text-left font-sans-clean text-xs font-medium uppercase tracking-[0.18em] py-3 border-b border-[#26272B] focus-visible:outline-2 focus-visible:outline-[#C5A059] cursor-pointer ${
                  isActive ? 'text-[#C5A059]' : 'text-[#A8AAB0] hover:text-[#FFFFFF]'
                }`}
              >
                {link.label}
              </button>
            );
          })}

          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
              'Hello PERZAURA, I would like assistance placing an order.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="block w-full text-left font-sans-clean text-xs font-medium uppercase tracking-[0.18em] py-3 text-[#A8AAB0] hover:text-[#C5A059] focus-visible:outline-2 focus-visible:outline-[#C5A059]"
          >
            WhatsApp (078 579 1791)
          </a>
        </div>
      )}
    </header>
  );
};
