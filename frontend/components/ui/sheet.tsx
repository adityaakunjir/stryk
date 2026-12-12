"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";

/** Bottom sheet: the one modal pattern on phones. Tap outside or X to close. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="sheet"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-end justify-center bg-black/70"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-[28px] border-t border-line-strong s-card-raised text-ink"
          >
            <div className="mx-auto mt-3 h-1 w-10 shrink-0 rounded-full bg-white/15" />
            <div className="flex shrink-0 items-center justify-between px-4 pb-2 pt-3">
              <h2 className="text-[20px] font-semibold">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Close" className="s-press grid size-10 place-items-center rounded-full bg-white/[0.06] text-ink-2">
                <X size={18} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[calc(16px+env(safe-area-inset-bottom))]">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
