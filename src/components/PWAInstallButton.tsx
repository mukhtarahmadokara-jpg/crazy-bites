import React, { useState } from 'react';
import { Download, Share, PlusSquare, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'mobile' | 'footer';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const buttonClasses: Record<'header' | 'mobile' | 'footer', string> = {
    header:
      'hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#0D7A3E] hover:bg-[#0A6332] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap',
    mobile:
      'w-full py-2.5 px-4 rounded-full bg-[#0D7A3E] hover:bg-[#0A6332] text-sm font-bold text-white flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer',
    footer:
      'inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer',
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={buttonClasses[variant]}
        aria-label="Install Chaska Bites App"
      >
        <Download className="w-4 h-4 shrink-0" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClasses[variant]}
          aria-label="Install Chaska Bites on iPhone or iPad"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          Install App
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-[#EFE7DC] text-[#0F172A]">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-3">
                  <img
                    src="/pwa-192x192.png"
                    alt="Chaska Bites"
                    className="w-11 h-11 rounded-xl border border-[#EFE7DC]"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h3 id="ios-install-title" className="text-base font-extrabold text-[#0F172A]">
                      Install Chaska Bites
                    </h3>
                    <p className="text-xs text-[#52525B]">Free mobile app on iPhone &amp; iPad</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#F8F5F0] text-[#52525B] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ol className="space-y-3 text-sm text-[#334155] my-4">
                <li className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#FFF1E5] text-[#C2271D] flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    1. Tap the <strong>Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-lg bg-[#ECFDF5] text-[#0D7A3E] flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-full bg-[#0F172A] hover:bg-[#1E293B] py-2.5 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
