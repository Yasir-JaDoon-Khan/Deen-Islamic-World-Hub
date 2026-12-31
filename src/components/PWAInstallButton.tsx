import React, { useState } from 'react';
import { CheckCircle2, Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { canPromptInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F5149] dark:text-[#74B8AB]">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Installed on this device</span>
      </div>
    );
  }

  if (!canPromptInstall && !isIOS) {
    return (
      <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
        Use your browser menu &rarr; &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;.
      </p>
    );
  }

  const handleClick = async () => {
    if (canPromptInstall) {
      await promptInstall();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="min-h-[38px] px-4 py-2 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        Install App
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Install Deen Islam World Hub on iPhone or iPad"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.1] dark:border-white/[0.12] p-5 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  Add Deen Islam World Hub to Home Screen
                </h4>
                <p className="text-xs text-[#56635F] dark:text-[#98A6A1] mt-0.5">
                  Open Deen Islam World Hub full-screen with fast offline access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-2.5 text-xs text-[#32403C] dark:text-[#CFD7D4] list-decimal list-inside">
              <li>
                Tap the <Share className="inline w-3.5 h-3.5 mx-0.5 text-[#0F5149] dark:text-[#74B8AB]" /> Share icon in Safari.
              </li>
              <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
              <li>Tap <strong>Add</strong> in the top right corner.</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[38px] rounded-xl bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] text-xs font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
