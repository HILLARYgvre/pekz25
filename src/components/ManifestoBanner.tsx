import { motion } from 'motion/react';
import { WordReveal } from './WordReveal';
import { useFriendshipCounter } from '../utils/friendshipTime';

export function ManifestoBanner() {
  const { days, hours, minutes, seconds } = useFriendshipCounter();

  const pad = (n: number) => String(n).padStart(2, '0');

  const counterItems = [
    { value: String(days), label: 'Hari' },
    { value: pad(hours), label: 'Jam' },
    { value: pad(minutes), label: 'Menit' },
    { value: pad(seconds), label: 'Detik' },
  ];

  return (
    <section className="relative w-full py-20 sm:py-28 px-4 sm:px-8 lg:px-12 bg-surface-container-low border-t border-white/[0.06] text-center overflow-hidden">
      {/* Subtle Ambient Accent Glow */}
      <div
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[240px] bg-primary-container/10 rounded-full blur-[120px] pointer-events-none"
      />

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center gap-8">
        {/* Main White Quote */}
        <WordReveal
          as="blockquote"
          text="“Pokonya pokonya no ges hihu”"
          stagger={0.05}
          className="font-headline-xl text-[42px] sm:text-[62px] md:text-[74px] uppercase text-on-surface leading-[1.02] tracking-wide text-balance drop-shadow-lg"
        />

        {/* Pure Numeric Live Counter (365-hari style, Hari · Jam · Menit · Detik since 28.04.2025) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-2xl flex flex-col items-center gap-3"
        >
          <div className="w-full grid grid-cols-4 divide-x divide-white/[0.08] bg-surface-container/90 backdrop-blur-md border border-white/[0.08] rounded-2xl overflow-hidden shadow-2xl">
            {counterItems.map((item) => (
              <div
                key={item.label}
                className="py-5 sm:py-6 px-2 sm:px-4 flex flex-col items-center justify-center gap-1"
              >
                <span className="font-display-hero text-[38px] sm:text-[54px] leading-none text-on-surface tabular-nums tracking-tight">
                  {item.value}
                </span>
                <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-primary font-semibold">
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          <span className="font-mono text-[12px] tracking-[0.22em] text-on-surface-variant/75 tabular-nums">
            28 · 04 · 2025
          </span>
        </motion.div>
      </div>
    </section>
  );
}
