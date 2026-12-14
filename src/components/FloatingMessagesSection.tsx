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

const FLOAT_OFFSETS = [
  { x: [-14, 16, -14], y: [-8, 10, -8], r: [-1.2, 1.0, -1.2], d: 6.2 },
  { x: [16, -14, 16], y: [9, -11, 9], r: [1.1, -0.9, 1.1], d: 7.1 },
  { x: [-12, 14, -12], y: [11, -8, 11], r: [-0.8, 1.2, -0.8], d: 6.7 },
  { x: [14, -16, 14], y: [-10, 9, -10], r: [0.9, -1.1, 0.9], d: 7.5 },
];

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

  // Distribute unique messages evenly across up to 3 visual lanes (zero duplicates)
  const lanes = useMemo(() => {
    const grouped: GuestbookMessage[][] = [[], [], []];
    messages.forEach((msg, i) => {
      grouped[i % 3].push(msg);
    });
    return grouped.filter((lane) => lane.length > 0);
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

    try {
      const ok = await onSubmitMessage(cleanAuthor, cleanText);
      if (ok) {
        setAuthor('');
        setText('');
      }
    } catch {
      setErrorMsg('Gagal mengirim pesan ke server. Coba beberapa saat lagi.');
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

      {/* Floating Sky Stage (Unique Messages Only — Zero Duplication) OR Clean Grid List */}
      {isLoading ? (
        <div className="min-h-[280px] rounded-2xl border border-white/[0.06] bg-surface-container/40 flex items-center justify-center text-[13px] font-mono text-on-surface-variant">
          Memuat pesan...
        </div>
      ) : messages.length === 0 ? (
        <div className="min-h-[260px] rounded-2xl border border-white/[0.06] bg-surface-container/40 flex items-center justify-center text-[14px] text-on-surface-variant">
          Belum ada pesan. Jadilah yang pertama nitip kata hari ini.
        </div>
      ) : viewMode === 'floating' ? (
        <div className="relative rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#171616] via-[#0e0e0e] to-[#151414] py-10 sm:py-12 px-4 sm:px-8 overflow-hidden">
          <div className="flex flex-col gap-6 sm:gap-8">
            {lanes.map((laneMsgs, laneIndex) => (
              <div
                key={laneIndex}
                className="flex flex-wrap items-center justify-center gap-6 sm:gap-9 py-2"
              >
                {laneMsgs.map((msg, idx) => {
                  const preset = FLOAT_OFFSETS[(idx + laneIndex) % FLOAT_OFFSETS.length];
                  const staggerDelay = ((idx + laneIndex) % 5) * 0.25;

                  return (
                    <motion.button
                      key={msg.id}
                      type="button"
                      onClick={() => setSelectedNote(msg)}
                      animate={
                        prefersReduced
                          ? undefined
                          : {
                              x: preset.x,
                              y: preset.y,
                              rotate: preset.r,
                            }
                      }
                      transition={
                        prefersReduced
                          ? undefined
                          : {
                              duration: preset.d,
                              delay: staggerDelay,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }
                      }
                      whileHover={{ scale: 1.05, rotate: 0 }}
                      className="text-left max-w-[290px] sm:max-w-[330px] px-5 py-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] hover:border-primary-container/55 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.35)] transition-colors cursor-pointer"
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

      {/* Focused Note Reader Modal */}
      {selectedNote && (
        <div
          data-lenis-prevent=""
          data-lenis-prevent-wheel=""
          data-lenis-prevent-touch=""
          className="fixed inset-0 z-50 bg-background/85 backdrop-blur-lg flex items-center justify-center p-4 overscroll-contain"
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
