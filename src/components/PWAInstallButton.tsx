import React, { useState } from 'react';
import {
  Download,
  Share,
  PlusSquare,
  MoreVertical,
  Copy,
  Check,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'mobile' | 'footer';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  // Only hide when actually running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const buttonClasses: Record<'header' | 'mobile' | 'footer', string> = {
    header:
      'inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0D7A3E] hover:bg-[#0A6332] w-9 h-9 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer whitespace-nowrap',
    mobile:
      'w-full py-2.5 px-4 rounded-full bg-[#0D7A3E] hover:bg-[#0A6332] text-sm font-bold text-white flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer',
    footer:
      'inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer',
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClasses[variant]}
        aria-label="Install Chaska Bites App"
        title="Install Chaska Bites App"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className={variant === 'header' ? 'hidden sm:inline' : ''}>
          Install App
        </span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl border border-[#EFE7DC] text-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="Chaska Bites"
                  className="w-12 h-12 rounded-xl border border-[#EFE7DC] shadow-xs"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h3
                    id="pwa-install-title"
                    className="text-base font-extrabold text-[#0F172A]"
                  >
                    Install Chaska Bites App
                  </h3>
                  <p className="text-xs text-[#52525B]">
                    100% Free — Add to your phone home screen
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#F8F5F0] text-[#52525B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-[#334155] mb-4">
                <li className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#FFF1E5] text-[#C2271D] flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    1. Safari میں نیچے <strong>Share</strong> بٹن دبائیں۔
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#0D7A3E] flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    2. نیچے آ کر <strong>Add to Home Screen</strong> دبائیں۔
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-[#334155] mb-4">
                <li className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#FFF1E5] text-[#C2271D] flex items-center justify-center shrink-0">
                    <MoreVertical className="w-4 h-4" />
                  </span>
                  <span>
                    1. Chrome براؤزر میں اوپر دائیں کونے کے <strong>3 ڈاٹس (⋮)</strong> دبائیں۔
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-lg bg-[#ECFDF5] text-[#0D7A3E] flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4" />
                  </span>
                  <span>
                    2. <strong>Install app</strong> یا <strong>Add to Home screen</strong> پر کلک کریں۔
                  </span>
                </li>
              </ol>
            )}

            <p className="text-xs text-[#52525B] bg-[#FBF9F5] border border-[#EFE7DC] rounded-xl p-3 mb-4 leading-relaxed">
              اگر آپ یہ لنک WhatsApp یا Preview میں کھولے ہوئے ہیں تو پہلے نیچے سے لنک کاپی کر کے براہِ راست <strong>Chrome / Safari</strong> میں کھولیں۔
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-[#EFE7DC] bg-[#FBF9F5] hover:bg-[#F3EFE8] py-2.5 text-xs font-bold text-[#0F172A] transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#0D7A3E]" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy Link
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex-1 rounded-full bg-[#0F172A] hover:bg-[#1E293B] py-2.5 text-xs font-bold text-white transition-colors cursor-pointer"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
