import { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import type { GuestbookMessage } from '../data/squadData';
import { WordReveal } from './WordReveal';

interface FloatingMessagesSectionProps {
  messages: GuestbookMessage[];
  canPostToday: boolean;
  todayMessage: GuestbookMessage | null;
  isLoading: boolean;
  isSubmitting: boolean;
  onSubmitMessage: (author: string, text: string) => Promise<boolean>;
}

const LANE_SPEEDS = [42, 54, 46];
const LANE_DIRECTIONS: ('left' | 'right')[] = ['left', 'right', 'left'];
const BOB_AMOUNTS = [10, -12, 8, -9, 11, -7];
const TILTS = [-1.4, 1.1, -0.8, 1.5, -1.1, 0.9];

function formatShortDate(dateKey: string): string {
  try {
    const [y, m, d] = dateKey.split('-').map(Number);
    if (!y || !m || !d) return dateKey;
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
  } catch {
    return dateKey;
  }
}

export function FloatingMessagesSection({
  messages,
  canPostToday,
  todayMessage,
  isLoading,
  isSubmitting,
  onSubmitMessage,
}: FloatingMessagesSectionProps) {
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [viewMode, setViewMode] = useState<'floating' | 'list'>('floating');
  const [selectedNote, setSelectedNote] = useState<GuestbookMessage | null>(null);
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!selectedNote) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedNote(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNote]);

  // Split messages evenly across 3 depth lanes so floating notes never collide
  const lanes = useMemo(() => {
    const grouped: GuestbookMessage[][] = [[], [], []];
    messages.forEach((msg, i) => {
      grouped[i % 3].push(msg);
    });
    return grouped;
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanAuthor = author.trim();
    const cleanText = text.trim();

    if (!cleanAuthor) {
      setErrorMsg('Isi nama atau inisial dulu ya.');
      return;
    }
    if (cleanText.length < 2) {
      setErrorMsg('Tulis pesan minimal 2 huruf.');
      return;
    }

    const ok = await onSubmitMessage(cleanAuthor, cleanText);
    if (ok) {
      setAuthor('');
      setText('');
    }
  };

  return (
    <section
      id="top-moments"
      className="relative w-full max-w-[1440px] mx-auto py-16 sm:py-20 px-4 sm:px-8 lg:px-12 flex flex-col gap-8"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-container block mb-1">
            Dinding Pesan · {messages.length} Catatan
          </span>
          <WordReveal
            as="h2"
            text="Titip Kata · Peksis 25"
            stagger={0.05}
            className="font-headline-xl text-[34px] sm:text-[44px] leading-none text-on-surface uppercase tracking-tight"
          />
          <p className="text-[13px] text-on-surface-variant mt-1.5">
            Siapa pun yang buka web ini bisa ninggalin satu pesan. Maksimal 1 kali sehari.
          </p>
        </div>

        {/* Floating / List Switcher */}
        <div className="flex items-center gap-1 p-1 bg-surface-container border border-white/[0.06] rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('floating')}
            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-label-badge font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'floating'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Melayang
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-label-badge font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'list'
                ? 'bg-primary-container text-on-primary-container'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Semua Pesan
          </button>
        </div>
      </div>

      {/* Visitor Message Composer (1 user / 1 day / 1 message) */}
      <div className="bg-surface-container/90 border border-white/[0.08] rounded-2xl p-4 sm:p-5">
        {canPostToday ? (
          <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-3 items-stretch">
            <div className="md:w-52 shrink-0">
              <label htmlFor="guest-author" className="sr-only">
                Nama atau inisial
              </label>
              <input
                id="guest-author"
                type="text"
                maxLength={28}
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Nama / inisial..."
                disabled={isSubmitting}
                className="w-full h-11 px-3.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-[13.5px] text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none transition-colors"
              />
            </div>

            <div className="relative flex-1">
              <label htmlFor="guest-text" className="sr-only">
                Tulis pesan singkat
              </label>
              <input
                id="guest-text"
                type="text"
                maxLength={140}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Tinggalkan kata-kata buat Peksis 25..."
                disabled={isSubmitting}
                className="w-full h-11 pl-3.5 pr-14 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-[13.5px] text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none transition-colors"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-on-surface-variant/60 tabular-nums pointer-events-none">
                {text.length}/140
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="h-11 px-5 rounded-xl bg-primary-container hover:bg-primary-container/90 disabled:opacity-50 text-on-primary-container text-[13px] font-headline-md font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-2"
            >
              <span>{isSubmitting ? 'Mengirim...' : 'Kirim Pesan'}</span>
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
            <div className="flex items-center gap-2.5 text-on-surface">
              <span className="material-symbols-outlined text-[20px] text-primary">
                event_available
              </span>
              <span>
                Kamu sudah kirim 1 pesan hari ini. Jatah berikutnya kebuka lagi besok.
              </span>
            </div>
            {todayMessage && (
              <span className="text-[12px] font-mono text-on-surface-variant truncate max-w-md">
                Pesanmu: “{todayMessage.text}” — {todayMessage.author}
              </span>
            )}
          </div>
        )}

        {errorMsg && (
          <p className="text-[12px] text-primary mt-2 font-medium" role="alert">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Floating Sky Stage OR Clean Grid List */}
      {isLoading ? (
        <div className="min-h-[340px] rounded-2xl border border-white/[0.06] bg-surface-container/40 flex items-center justify-center text-[13px] font-mono text-on-surface-variant">
          Memuat pesan...
        </div>
      ) : messages.length === 0 ? (
        <div className="min-h-[280px] rounded-2xl border border-white/[0.06] bg-surface-container/40 flex items-center justify-center text-[14px] text-on-surface-variant">
          Belum ada pesan. Jadilah yang pertama nitip kata hari ini.
        </div>
      ) : viewMode === 'floating' ? (
        <div className="relative rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#171616] via-[#0e0e0e] to-[#151414] py-10 sm:py-12 overflow-hidden">
          {/* Atmospheric edge masks for silky entry/exit */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-12 sm:w-24 bg-gradient-to-r from-[#111111] to-transparent z-20"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-12 sm:w-24 bg-gradient-to-l from-[#111111] to-transparent z-20"
          />

          <div className="flex flex-col gap-7 sm:gap-9">
            {lanes.map((laneMsgs, laneIndex) => {
              if (laneMsgs.length === 0) return null;
              const minItems = Math.max(laneMsgs.length, 4);
              const baseItems: GuestbookMessage[] = [];
              while (baseItems.length < minItems) {
                baseItems.push(...laneMsgs);
              }
              const direction = LANE_DIRECTIONS[laneIndex % LANE_DIRECTIONS.length];
              const durationSec = LANE_SPEEDS[laneIndex % LANE_SPEEDS.length];

              return (
                <div key={laneIndex} className="floating-lane relative w-full overflow-hidden py-3">
                  <div
                    className="floating-track flex items-center w-max"
                    style={
                      prefersReduced
                        ? undefined
                        : {
                            animation: `${
                              direction === 'left' ? 'float-drift-left' : 'float-drift-right'
                            } ${durationSec}s linear infinite`,
                          }
                    }
                  >
                    {[0, 1].map((dupIdx) => (
                      <div
                        key={dupIdx}
                        aria-hidden={dupIdx === 1 || undefined}
                        className="flex items-center gap-6 sm:gap-8 pr-6 sm:pr-8 shrink-0"
                      >
                        {baseItems.map((msg, idx) => {
                          const bob = BOB_AMOUNTS[(idx + laneIndex) % BOB_AMOUNTS.length];
                          const tilt = TILTS[(idx + laneIndex * 2) % TILTS.length];
                          const bobDuration = 4.2 + ((idx + laneIndex) % 4) * 0.8;

                          return (
                            <motion.button
                              key={`${msg.id}-${dupIdx}-${idx}`}
                              type="button"
                              tabIndex={dupIdx === 1 ? -1 : undefined}
                              onClick={() => setSelectedNote(msg)}
                              animate={
                                prefersReduced
                                  ? undefined
                                  : {
                                      y: [0, bob, 0, -bob * 0.7, 0],
                                      rotate: [tilt, -tilt * 0.6, tilt],
                                    }
                              }
                              transition={
                                prefersReduced
                                  ? undefined
                                  : {
                                      duration: bobDuration,
                                      repeat: Infinity,
                                      ease: 'easeInOut',
                                    }
                              }
                              whileHover={{ scale: 1.05, rotate: 0 }}
                              className="text-left max-w-[270px] sm:max-w-[310px] shrink-0 px-5 py-3.5 rounded-2xl bg-white/[0.035] hover:bg-white/[0.08] border border-white/[0.08] hover:border-primary-container/55 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.35)] transition-colors cursor-pointer"
                            >
                              <p className="text-[14px] sm:text-[15px] text-on-surface leading-snug font-medium">
                                “{msg.text}”
                              </p>
                              <div className="mt-2 flex items-center gap-2 text-[11px] font-mono text-primary/90">
                                <span className="font-semibold text-on-surface-variant">
                                  — {msg.author}
                                </span>
                                <span aria-hidden="true" className="text-white/25">
                                  ·
                                </span>
                                <span className="text-on-surface-variant/60">
                                  {formatShortDate(msg.dateKey)}
                                </span>
                              </div>
                            </motion.button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className="p-5 rounded-xl bg-surface-container border border-white/[0.07] flex flex-col justify-between gap-3"
            >
              <p className="text-[14px] text-on-surface leading-relaxed">“{msg.text}”</p>
              <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant pt-2 border-t border-white/[0.06]">
                <span className="font-semibold text-on-surface">— {msg.author}</span>
                <span>{formatShortDate(msg.dateKey)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Focused Note Reader Modal (lightweight inline dialog) */}
      {selectedNote && (
        <div
          className="fixed inset-0 z-50 bg-background/85 backdrop-blur-lg flex items-center justify-center p-4"
          onClick={() => setSelectedNote(null)}
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative w-full max-w-md rounded-2xl bg-surface-container border border-white/10 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedNote(null)}
              aria-label="Tutup pesan"
              className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-surface-container-high hover:bg-primary-container text-on-surface flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
            <span className="font-mono text-[11px] uppercase tracking-wider text-primary font-semibold">
              Pesan Pengunjung · {formatShortDate(selectedNote.dateKey)}
            </span>
            <p className="mt-3 text-[18px] text-on-surface leading-relaxed font-medium">
              “{selectedNote.text}”
            </p>
            <p className="mt-4 text-[13px] font-mono text-on-surface-variant">
              — {selectedNote.author}
            </p>
          </motion.div>
        </div>
      )}
    </section>
  );
}
