import React, { useState, useEffect } from 'react';
import { Keyboard, Smartphone, X } from 'lucide-react';

export const MobileKeyboardGuard: React.FC = () => {
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const checkViewport = () => {
      if (typeof window === 'undefined') return;
      const smallWidth = window.innerWidth < 768;
      const coarsePointer =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      setIsMobileViewport(smallWidth || (coarsePointer && window.innerWidth < 900));
    };

    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  if (!isMobileViewport || dismissed) return null;

  return (
    <div
      className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs sm:text-sm flex items-start gap-3 shadow-xs animate-in fade-in duration-200"
      role="note"
      data-testid="mobile-keyboard-guard"
    >
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-300">
        <Smartphone className="h-4 w-4" />
      </div>

      <div className="flex-1 space-y-1">
        <div className="flex items-center gap-1.5 font-bold text-foreground">
          <Keyboard className="h-4 w-4 text-primary" />
          <span>Disarankan Menggunakan Keyboard Fisik</span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Aplikasi <b>asailmu — Master Mengetik 10 Jari</b> dirancang khusus untuk latihan menggunakan keyboard fisik (laptop/PC atau keyboard Bluetooth/OTG eksternal). Jika kamu sudah menghubungkan keyboard eksternal, kamu dapat menutup pesan ini.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-amber-500/15 transition-colors shrink-0"
        aria-label="Tutup peringatan keyboard fisik"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
};
