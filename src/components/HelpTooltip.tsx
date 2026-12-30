import React, { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { GLOSSARY_TERMS } from '../lib/glossary';
import { ModalSheet } from './ui/Primitives';

interface Props {
  termId: string;
  label?: string;
}

export function HelpTooltip({ termId, label }: Props) {
  const [open, setOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const entry = GLOSSARY_TERMS.find((t) => t.id === termId);
  if (!entry) return null;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setShowAdvanced(false);
          setOpen(true);
        }}
        aria-label={label || `Explain ${entry.term}`}
        title={`What is ${entry.term}?`}
        className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[#D4A017]/80 hover:text-[#E5BC4F] hover:bg-[#D4A017]/15 cursor-pointer shrink-0 align-middle transition-colors"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      <ModalSheet
        open={open}
        title={entry.term}
        subtitle={`${entry.category} · Plain-English guide`}
        onClose={() => setOpen(false)}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl bg-[#0B6B3A]/15 border border-[#1FA34A]/30">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1FA34A] mb-1">
              Simple explanation
            </p>
            <p className="text-sm text-[#FFF3E6] leading-relaxed">{entry.simple}</p>
          </div>

          {entry.example && (
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] text-xs text-[#FFF3E6]/80">
              <strong className="text-[#E5BC4F]">Example:</strong> {entry.example}
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-xs font-medium text-[#E5BC4F] hover:underline cursor-pointer"
            >
              {showAdvanced ? 'Hide advanced explanation' : 'Read advanced explanation →'}
            </button>
            {showAdvanced && (
              <p className="mt-2 p-3.5 rounded-xl bg-[#050505] border border-white/10 text-xs text-[#FFF3E6]/80 leading-relaxed">
                {entry.advanced}
              </p>
            )}
          </div>
        </div>
      </ModalSheet>
    </>
  );
}
