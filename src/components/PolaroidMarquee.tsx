import type { PolaroidMemory } from '../data/squadData';
import { ResilientImage } from './ResilientImage';
import { WordReveal } from './WordReveal';

interface PolaroidMarqueeProps {
  memories: PolaroidMemory[];
  onSelectMemory: (memory: PolaroidMemory) => void;
}

export function PolaroidMarquee({ memories, onSelectMemory }: PolaroidMarqueeProps) {
  const renderCard = (memory: PolaroidMemory, keyPrefix: string) => (
    <button
      key={`${keyPrefix}-${memory.id}`}
      type="button"
      onClick={() => onSelectMemory(memory)}
      className="group/card text-left relative w-72 shrink-0 p-3 bg-surface-container rounded-xl border border-white/[0.06] shadow-lg hover:border-primary-container/50 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(229,9,20,0.22)] transition-all duration-300 cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-container"
    >
      <div className="w-full aspect-[16/10] rounded-lg overflow-hidden bg-surface-container-high">
        <ResilientImage
          src={memory.imageUrl}
          alt={memory.title}
          fallbackLabel={memory.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover/card:scale-105"
        />
      </div>
      <div className="pt-2.5 flex justify-between items-baseline gap-3">
        <span className="font-headline-md text-[14px] font-semibold text-on-surface truncate">
          {memory.title}
        </span>
        <span className="text-[11px] font-mono text-primary/90 shrink-0 tabular-nums">
          {memory.date}
        </span>
      </div>
      <p className="text-[12px] text-on-surface-variant/85 line-clamp-1 mt-0.5">{memory.caption}</p>
    </button>
  );

  return (
    <section
      id="memories-and-clips"
      className="relative w-full py-12 sm:py-14 overflow-hidden bg-surface-container-lowest border-y border-white/[0.06]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-primary-container text-[20px]">
            photo_library
          </span>
          <WordReveal
            as="h2"
            text="Memories Feed"
            stagger={0.04}
            className="font-label-action text-[13px] font-semibold uppercase tracking-[0.14em] text-on-surface-variant"
          />
        </div>
        <span className="text-[12px] font-mono text-on-surface-variant/60 hidden sm:inline-block">
          Hover untuk berhenti · Klik untuk lihat
        </span>
      </div>

      {/* Marquee Track Wrapper */}
      <div className="relative w-full flex overflow-x-hidden group cursor-grab">
        <div className="flex gap-4 shrink-0 animate-[marquee_48s_linear_infinite] animate-marquee-track group-hover:[animation-play-state:paused] py-2 pl-4 sm:pl-8">
          {memories.map((mem) => renderCard(mem, 'a'))}
        </div>
        <div
          aria-hidden="true"
          className="flex gap-4 shrink-0 animate-[marquee_48s_linear_infinite] animate-marquee-track group-hover:[animation-play-state:paused] py-2 pl-4"
        >
          {memories.map((mem) => renderCard(mem, 'b'))}
        </div>
      </div>
    </section>
  );
}
