import { useState, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'motion/react';
import type { CastCategory, CastMember } from '../data/squadData';
import { ResilientImage } from './ResilientImage';
import { WordReveal } from './WordReveal';
import {
  getImageZoomClass,
  getObjectPositionClass,
  getOriginClass,
} from '../utils/imageLayout';

gsap.registerPlugin(ScrollTrigger);

interface CastSectionProps {
  members: CastMember[];
  onSelectMember: (member: CastMember) => void;
  onOpenStudio: () => void;
  onEditMember: (member: CastMember) => void;
}

const FILTERS: { id: 'all' | CastCategory; label: string }[] = [
  { id: 'all', label: 'All 16' },
  { id: 'pekak', label: 'Pekak' },
  { id: 'filsuf', label: 'Filsuf' },
  { id: 'word', label: 'Word' },
  { id: 'doi', label: 'Doi' },
];

function formatExternalUrl(url: string, fallbackBase?: string): string {
  const trimmed = url.trim();
  if (!trimmed) return fallbackBase || '#';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('@')) {
    return `https://instagram.com/${trimmed.slice(1)}`;
  }
  if (trimmed.includes('.')) return `https://${trimmed}`;
  return fallbackBase ? `${fallbackBase}${trimmed}` : `https://${trimmed}`;
}

function InstagramLogo({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function LinkedInLogo({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

export function CastSection({
  members,
  onSelectMember,
  onOpenStudio,
  onEditMember,
}: CastSectionProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | CastCategory>('all');
  const gridRef = useRef<HTMLDivElement>(null);

  const filteredCast =
    activeFilter === 'all'
      ? members
      : members.filter((m) => m.categories.includes(activeFilter));

  // Responsive grid per category:
  // - Pekak (6): 3-3 on tablet/desktop, 2x3 on mobile
  // - Filsuf (4): 4 across on desktop, 2x2 on mobile/tablet
  // - Word (3) / Doi (3): 3 across on tablet/desktop, 2+1 on mobile
  // - All 16: 4x4 on desktop, 2x8 on mobile
  const gridColsClass =
    activeFilter === 'pekak'
      ? 'grid-cols-2 md:grid-cols-3'
      : activeFilter === 'filsuf'
        ? 'grid-cols-2 lg:grid-cols-4'
        : activeFilter === 'word' || activeFilter === 'doi'
          ? 'grid-cols-2 md:grid-cols-3'
          : 'grid-cols-2 md:grid-cols-4';

  const revealedIdsRef = useRef<Set<string>>(new Set());

  // GSAP ScrollTrigger: Subtle 'image-reveal' clip-path + card entrance when cards first enter the viewport
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const cards = Array.from(
        grid.querySelectorAll<HTMLElement>('.cast-card-item')
      ).filter((el) => {
        const id = el.dataset.memberId;
        return id && !revealedIdsRef.current.has(id);
      });

      if (cards.length === 0) return;

      cards.forEach((card) => {
        const shell = card.querySelector('.cast-card-reveal');
        const reveal = card.querySelector('.image-reveal');
        const imgWrap = card.querySelector('.image-reveal-img');
        if (shell) {
          gsap.set(shell, { opacity: 0, y: 28, scale: 0.97 });
        }
        if (reveal) {
          gsap.set(reveal, { clipPath: 'inset(100% 0% 0% 0%)' });
        }
        if (imgWrap) {
          gsap.set(imgWrap, { scale: 1.07 });
        }
      });

      ScrollTrigger.batch(cards, {
        start: 'top 90%',
        interval: 0.08,
        once: true,
        onEnter: (batch) => {
          const targets = batch as HTMLElement[];
          const shells: Element[] = [];
          const reveals: Element[] = [];
          const imgWraps: Element[] = [];

          targets.forEach((card) => {
            const id = card.dataset.memberId;
            if (id) revealedIdsRef.current.add(id);
            const shell = card.querySelector('.cast-card-reveal');
            const reveal = card.querySelector('.image-reveal');
            const imgWrap = card.querySelector('.image-reveal-img');
            if (shell) shells.push(shell);
            if (reveal) reveals.push(reveal);
            if (imgWrap) imgWraps.push(imgWrap);
          });

          if (shells.length > 0) {
            gsap.to(shells, {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.65,
              stagger: 0.14,
              ease: 'power3.out',
              clearProps: 'opacity,transform',
            });
          }

          if (reveals.length > 0) {
            gsap.to(reveals, {
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.85,
              stagger: 0.14,
              ease: 'power3.out',
              clearProps: 'clipPath',
            });
          }

          if (imgWraps.length > 0) {
            gsap.to(imgWraps, {
              scale: 1,
              duration: 0.95,
              stagger: 0.14,
              ease: 'power3.out',
              clearProps: 'transform',
            });
          }
        },
      });

      ScrollTrigger.refresh();
    }, grid);

    // Refresh downstream ScrollTrigger positions after filter transition settles
    const timer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 360);

    return () => {
      window.clearTimeout(timer);
      ctx.revert();
    };
  }, [activeFilter]);

  return (
    <section
      id="squad-cast"
      className="relative w-full max-w-[1440px] mx-auto py-16 sm:py-20 px-4 sm:px-8 lg:px-12 flex flex-col gap-8"
    >
      {/* Section Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-1.5 max-w-xl">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-container">
            PK &amp; OSIS 2025
          </span>
          <WordReveal
            as="h2"
            text="Top Cast · Peksis 25"
            stagger={0.055}
            className="font-headline-xl text-[36px] sm:text-[46px] leading-none text-on-surface uppercase tracking-tight"
          />
          <p className="text-on-surface-variant font-body-md text-[14px]">
            Enam belas orang di balik layar.
          </p>
        </div>

        {/* Filter Segmented Control + Quick Edit Studio CTA */}
        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-surface-container border border-white/[0.06] rounded-xl">
            {FILTERS.map((filter) => {
              const isActive = activeFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setActiveFilter(filter.id)}
                  className={`relative px-3.5 py-2 rounded-lg text-[12px] font-label-badge font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-on-primary-container'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="castFilterPill"
                      className="absolute inset-0 bg-primary-container rounded-lg shadow-sm"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{filter.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenStudio}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container border border-white/[0.08] hover:border-primary-container text-[12px] font-headline-md font-bold tracking-wide transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]">photo_camera</span>
            <span>Edit Foto &amp; Profil</span>
          </button>
        </div>
      </div>

      {/* Responsive Cast Grid */}
      <div
        ref={gridRef}
        className={`grid ${gridColsClass} gap-4 sm:gap-5 pt-1`}
      >
        <AnimatePresence mode="popLayout">
          {filteredCast.map((member) => {
            const igHref = formatExternalUrl(
              member.instagramUrl || member.handle,
              'https://instagram.com/'
            );
            const igDisplay = member.handle
              ? member.handle.startsWith('@')
                ? member.handle
                : `@${member.handle}`
              : `@${member.name.toLowerCase()}`;
            const hasLinkedin = member.linkedinUrl.trim().length > 0;
            const linkedinHref = hasLinkedin
              ? formatExternalUrl(member.linkedinUrl, 'https://linkedin.com/in/')
              : '';

            const posClass = getObjectPositionClass(member.imagePosX, member.imagePosY);
            const zoomClass = getImageZoomClass(member.imageZoom);
            const originClass = getOriginClass(member.imagePosX, member.imagePosY);

            return (
              <motion.div
                key={member.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                whileHover={{
                  y: -8,
                  scale: 1.025,
                  transition: { type: 'spring', stiffness: 320, damping: 22 },
                }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectMember(member)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectMember(member);
                  }
                }}
                role="button"
                tabIndex={0}
                data-member-id={member.id}
                className="cast-card-item group relative bg-surface-container rounded-xl border border-white/[0.06] hover:border-primary-container/50 overflow-hidden hover:z-30 hover:shadow-[0_18px_40px_rgba(229,9,20,0.28)] flex flex-col cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-container will-change-transform transition-colors"
              >
                <div className="cast-card-reveal flex flex-col flex-1 w-full h-full">
                  {/* Clean Portrait Container — Name Only */}
                  <div className="relative w-full aspect-[4/5] bg-surface-container-high overflow-hidden">
                    <div className="image-reveal w-full h-full will-change-[clip-path]">
                      <div className="image-reveal-img w-full h-full">
                        <div className={`w-full h-full ${zoomClass} ${originClass}`}>
                          <ResilientImage
                            src={member.imageUrl}
                            alt={member.name}
                            fallbackLabel={member.name}
                            className={`w-full h-full object-cover ${posClass} transition-transform duration-500 group-hover:scale-105`}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-surface-container/20 to-transparent pointer-events-none" />

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEditMember(member);
                      }}
                      aria-label={`Edit foto dan profil ${member.name}`}
                      title={`Edit foto & profil ${member.name}`}
                      className="absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-lowest/80 hover:bg-primary-container text-on-surface hover:text-on-primary-container border border-white/10 hover:border-primary-container backdrop-blur-md text-[11px] font-semibold transition-all cursor-pointer opacity-95 sm:opacity-80 group-hover:opacity-100"
                    >
                      <span className="material-symbols-outlined text-[14px]">edit</span>
                      <span>Edit</span>
                    </button>

                    <div className="absolute bottom-3 left-3.5 right-3.5">
                      <h3 className="font-headline-md text-[20px] sm:text-[22px] leading-tight text-on-surface font-bold">
                        {member.name}
                      </h3>
                    </div>
                  </div>

                  {/* Clean Card Footer — Bio + IG Logo/Username + Conditional LinkedIn */}
                  <div className="p-3.5 sm:p-4 flex flex-col gap-3 bg-surface-container flex-1 justify-between">
                    <p className="text-[12px] sm:text-[13px] text-on-surface-variant line-clamp-2 leading-relaxed">
                      {member.bio}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.06] text-[11px] font-mono">
                      <a
                        href={igHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-on-surface/90 hover:text-primary-container transition-colors truncate min-w-0"
                      >
                        <InstagramLogo className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span className="truncate">{igDisplay}</span>
                      </a>

                      {hasLinkedin && (
                        <a
                          href={linkedinHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[#70B5F9] hover:text-white transition-colors shrink-0"
                        >
                          <LinkedInLogo className="w-3.5 h-3.5 shrink-0" />
                          <span>LinkedIn</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
