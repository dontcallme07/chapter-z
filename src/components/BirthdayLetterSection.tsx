import React, { useState } from 'react';
import { MailOpen, RotateCcw, Pencil, Check } from 'lucide-react';
import { DEFAULT_BIRTHDAY_LETTER } from '../config/letterConfig';
import { audioEngine } from '../utils/audioEngine';

const STORAGE_KEY = 'zunairah_birthday_letter_v1';

export const BirthdayLetterSection: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [letterText, setLetterText] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved && saved.trim().length > 0 ? saved : DEFAULT_BIRTHDAY_LETTER;
    } catch {
      return DEFAULT_BIRTHDAY_LETTER;
    }
  });
  const [draftText, setDraftText] = useState(letterText);

  const handleOpenLetter = () => {
    setIsOpen(true);
    audioEngine.playCandleLight();
  };

  const handleSaveEdit = () => {
    const cleaned = draftText.trim() || DEFAULT_BIRTHDAY_LETTER;
    setLetterText(cleaned);
    try {
      localStorage.setItem(STORAGE_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
    setIsEditing(false);
  };

  const handleResetDefault = () => {
    setLetterText(DEFAULT_BIRTHDAY_LETTER);
    setDraftText(DEFAULT_BIRTHDAY_LETTER);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setIsEditing(false);
  };

  return (
    <section
      id="letter"
      className="relative overflow-hidden border-t border-white/10 bg-[#0F1113] py-24 sm:py-32"
    >
      {/* Subtle Ambient Golden Glow Particles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(194,178,128,0.08),transparent_65%)]"
      />

      <div className="relative mx-auto max-w-[960px] px-6 sm:px-10">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.25em] text-[#C2B280] uppercase">
            07 · Birthday Letter
          </p>
          <h2 className="mt-3 font-serif text-3xl text-white sm:text-5xl">
            A Note From Faraz
          </h2>
        </div>

        {/* Closed Animated Envelope */}
        {!isOpen ? (
          <div className="mx-auto mt-10 flex max-w-lg flex-col items-center sm:mt-14">
            <div className="relative w-full overflow-hidden rounded-2xl border border-[#C2B280]/40 bg-gradient-to-br from-[#123138] via-[#10262b] to-[#0F1113] p-6 sm:p-12 shadow-[0_30px_70px_rgba(0,0,0,0.65)]">
              {/* Envelope Triangular Flap Seam Lines */}
              <svg
                viewBox="0 0 400 240"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-full h-auto"
                aria-hidden="true"
              >
                <rect
                  x="4"
                  y="4"
                  width="392"
                  height="232"
                  rx="14"
                  stroke="rgba(194,178,128,0.4)"
                  strokeWidth="1.5"
                  fill="rgba(15,17,19,0.28)"
                />
                <path
                  d="M8 10 L200 132 L392 10"
                  stroke="rgba(194,178,128,0.55)"
                  strokeWidth="1.5"
                  fill="rgba(18,49,56,0.6)"
                />
                <path
                  d="M8 230 L145 120 M392 230 L255 120"
                  stroke="rgba(194,178,128,0.25)"
                  strokeWidth="1.2"
                />
                {/* Gold Wax Seal */}
                <circle
                  cx="200"
                  cy="130"
                  r="24"
                  fill="#C2B280"
                  stroke="#7D6D44"
                  strokeWidth="2.5"
                />
                <circle
                  cx="200"
                  cy="130"
                  r="18"
                  stroke="#0F1113"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
                <text
                  x="200"
                  y="136"
                  textAnchor="middle"
                  fill="#0F1113"
                  fontFamily="Playfair Display, Georgia, serif"
                  fontSize="18"
                  fontWeight="600"
                >
                  Z
                </text>
              </svg>

              <div className="mt-7 text-center sm:mt-8">
                <p className="font-serif text-xl italic text-[#E3E8E8]">
                  For Zunairah
                </p>
                <button
                  type="button"
                  onClick={handleOpenLetter}
                  className="mt-5 inline-flex min-h-[48px] w-full touch-manipulation items-center justify-center gap-2.5 border border-[#C2B280] bg-[#C2B280] px-8 text-xs font-semibold tracking-[0.22em] text-[#0F1113] uppercase transition-transform duration-200 hover:scale-[1.02] hover:bg-[#d8c896] sm:mt-6 sm:w-auto"
                >
                  <MailOpen className="h-4 w-4" />
                  <span>OPEN LETTER</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Opened Paper Letter Reveal */
          <div className="mx-auto mt-10 max-w-2xl animate-fade-in-up sm:mt-12">
            <div className="relative rounded-2xl border border-[#C2B280]/45 bg-[#F8F4EC] p-6 text-[#1A1C1E] shadow-[0_30px_80px_rgba(0,0,0,0.7)] sm:p-12">
              <div className="flex items-center justify-between border-b border-[#C2B280]/35 pb-4">
                <span className="font-serif text-sm tracking-[0.2em] text-[#7D6D44] uppercase">
                  Birthday Note
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#C2B280] font-serif text-xs font-semibold text-[#7D6D44]">
                  Z
                </span>
              </div>

              {!isEditing ? (
                <div className="mt-6 space-y-5 font-serif text-base leading-[1.82] text-[#1A1C1E] sm:mt-7 sm:text-[19px]">
                  {letterText.split(/\n\s*\n/).map((para, idx) => (
                    <p key={idx} className="whitespace-pre-line">
                      {para}
                    </p>
                  ))}
                </div>
              ) : (
                <div className="mt-6">
                  <textarea
                    rows={12}
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    aria-label="Edit birthday letter"
                    className="w-full rounded-xl border border-[#C2B280] bg-white p-4 font-serif text-base leading-relaxed text-[#1A1C1E] focus:outline-none focus:ring-2 focus:ring-[#123138]"
                  />
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      className="inline-flex h-10 items-center gap-2 bg-[#123138] px-5 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-[#1a434c]"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Save Letter</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetDefault}
                      className="inline-flex h-10 items-center gap-2 border border-[#123138]/30 px-4 text-xs font-medium tracking-[0.14em] text-[#123138] uppercase hover:border-[#123138]"
                    >
                      <span>Reset Default</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftText(letterText);
                        setIsEditing(false);
                      }}
                      className="inline-flex h-10 items-center px-3 text-xs text-[#555] hover:text-[#111]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#C2B280]/30 pt-6">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex h-10 items-center gap-2 border border-[#123138]/30 px-4 text-xs font-medium tracking-[0.16em] text-[#123138] uppercase transition-colors hover:bg-[#123138] hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Close Envelope</span>
                </button>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      setDraftText(letterText);
                      setIsEditing(true);
                    }}
                    className="inline-flex h-10 items-center gap-2 text-xs font-medium tracking-[0.14em] text-[#7D6D44] uppercase hover:text-[#123138]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Wording</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
