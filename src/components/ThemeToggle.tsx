import React from 'react';
import { Sun, Moon } from 'lucide-react';

interface ThemeToggleProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  className?: string;
  showLabel?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  theme,
  onToggleTheme,
  className = '',
  showLabel = false
}) => {
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      onClick={onToggleTheme}
      className={`relative inline-flex items-center space-x-2 px-3 py-1.5 rounded-full transition-all cursor-pointer shadow-md ${
        isLight
          ? 'bg-[#eceeef] text-[#2b2d31] border border-[#2b2d31]/20 hover:bg-[#cfd1d4]'
          : 'bg-[#34373c] text-[#d9dadc] border border-[#d9dadc]/15 hover:border-[#FFC93C]/50'
      } ${className}`}
      title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
      aria-label="Toggle Theme"
    >
      <div className="flex items-center justify-center">
        {isLight ? (
          <Sun className="w-4 h-4 text-[#8C6300] fill-[#FFC93C] animate-spin-slow" />
        ) : (
          <Moon className="w-4 h-4 text-[#FFC93C]" />
        )}
      </div>

      {showLabel ? (
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
          {isLight ? 'Silver Light' : 'Dark Mode'}
        </span>
      ) : (
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider hidden sm:inline">
          {isLight ? 'Light' : 'Dark'}
        </span>
      )}
    </button>
  );
};
