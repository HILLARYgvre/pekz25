import { useRef, useEffect, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'motion/react';
import type { Episode } from '../data/squadData';
import { ResilientImage } from './ResilientImage';
import { WordReveal } from './WordReveal';

gsap.registerPlugin(ScrollTrigger);

interface TimelineGalleryProps {
  episodes: Episode[];
  onWatchEpisode: (episode: Episode) => void;
}

export function TimelineGallery({ episodes, onWatchEpisode }: TimelineGalleryProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackWrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stRef = useRef<ScrollTrigger | null>(null);
  const revealedIdsRef = useRef<Set<string>>(new Set());
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const wrapper = trackWrapperRef.current;
    const track = trackRef.current;
    if (!section || !wrapper || !track) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const getScrollAmount = () => {
        const overflow = track.scrollWidth - wrapper.clientWidth;
        return overflow > 0 ? overflow + 32 : 0;
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top+=64',
          end: () => `+=${Math.max(Math.round(getScrollAmount() * 1.15), 600)}`,
          pin: true,
          scrub: 0.25,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            setScrollProgress(self.progress);
          },
        },
      });

      // Scroll smoothly across ALL cards and pause briefly on the final card before unpinning
      tl.to(track, {
        x: () => -getScrollAmount(),
        ease: 'none',
        duration: 0.92,
      }).to(track, {
        x: () => -getScrollAmount(),
        ease: 'none',
        duration: 0.08,
      });

      stRef.current = tl.scrollTrigger || null;
    }, section);

    // Keep ScrollTrigger geometry synced on resize or image/layout shifts
    let rafId = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
    });
    ro.observe(track);
    ro.observe(wrapper);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      stRef.current = null;
      ctx.revert();
    };
  }, [episodes.length]);

  // Subtle GSAP + ClipPath 'image-reveal' when each Timeline card first enters the viewport
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const cards = Array.from(
      track.querySelectorAll<HTMLElement>('.timeline-card-item')
    ).filter((el) => {
      const id = el.dataset.episodeId;
      return id && !revealedIdsRef.current.has(id);
    });

    if (cards.length === 0) return;

    const revealCtx = gsap.context(() => {
      cards.forEach((card) => {
        const reveal = card.querySelector('.image-reveal');
        const imgWrap = card.querySelector('.image-reveal-img');
        if (reveal) {
          gsap.set(reveal, { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0.4 });
        }
        if (imgWrap) {
          gsap.set(imgWrap, { scale: 1.07 });
        }
      });
    }, track);

    const observer = new IntersectionObserver(
      (entries) => {
        let enterBatchIdx = 0;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const card = entry.target as HTMLElement;
          const id = card.dataset.episodeId;
          if (!id || revealedIdsRef.current.has(id)) {
            observer.unobserve(card);
            return;
          }

          revealedIdsRef.current.add(id);
          observer.unobserve(card);

          const delay = enterBatchIdx * 0.08;
          enterBatchIdx += 1;

          const reveal = card.querySelector('.image-reveal');
          const imgWrap = card.querySelector('.image-reveal-img');

          if (reveal) {
            gsap.to(reveal, {
              clipPath: 'inset(0% 0% 0% 0%)',
              opacity: 1,
              duration: 0.85,
              delay,
              ease: 'power3.out',
              clearProps: 'clipPath,opacity',
            });
          }

          if (imgWrap) {
            gsap.to(imgWrap, {
              scale: 1,
              duration: 1.0,
              delay,
              ease: 'power3.out',
              clearProps: 'transform',
            });
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: '0px -2% -4% 0px',
      }
    );

    cards.forEach((card) => observer.observe(card));

    return () => {
      observer.disconnect();
      revealCtx.revert();
    };
  }, [episodes.length]);

  const stepScroll = (direction: 'prev' | 'next') => {
    const st = stRef.current;
    if (st) {
      const span = st.end - st.start;
      const step = Math.max(span * 0.22, 240);
      const currentY = Math.max(st.start, Math.min(st.end, window.scrollY));
      const targetY =
        direction === 'next'
          ? Math.min(st.end - 4, currentY + step)
          : Math.max(st.start + 4, currentY - step);
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    } else if (trackWrapperRef.current) {
      trackWrapperRef.current.scrollBy({
        left: direction === 'prev' ? -380 : 380,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section
      ref={sectionRef}
      id="timeline-gallery"
      className="relative w-full py-12 sm:py-16 bg-surface-container-lowest border-y border-white/[0.06] overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-container block mb-1">
            Season Milestones · Horizontal Memory Gallery
          </span>
          <WordReveal
            as="h2"
            text="Episodes & Memories · Cinematic Journey"
            stagger={0.05}
            className="font-headline-xl text-[34px] sm:text-[44px] leading-none text-on-surface uppercase tracking-tight"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          <span className="text-on-surface-variant/75 font-mono text-[12px] flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-primary-container">
              east
            </span>
            Scroll ke bawah untuk geser semua memori
          </span>
          <div className="flex items-center gap-2">
            <button
              aria-label="Previous memories"
              onClick={() => stepScroll('prev')}
              className="w-10 h-10 rounded-lg bg-surface-container border border-white/[0.08] flex items-center justify-center text-on-surface hover:bg-primary-container hover:border-primary-container transition-colors cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_left</span>
            </button>
            <button
              aria-label="Next memories"
              onClick={() => stepScroll('next')}
              className="w-10 h-10 rounded-lg bg-surface-container border border-white/[0.08] flex items-center justify-center text-on-surface hover:bg-primary-container hover:border-primary-container transition-colors cursor-pointer"
              type="button"
            >
              <span className="material-symbols-outlined text-[20px]">chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Horizontal Scroll-Driven Track */}
      <div ref={trackWrapperRef} className="w-full overflow-hidden">
        <div
          ref={trackRef}
          className="flex flex-nowrap gap-5 pl-4 sm:pl-8 lg:pl-12 pr-12 sm:pr-20 pb-6 pt-2 w-max select-none will-change-transform"
        >
          {episodes.map((ep) => (
            <motion.div
              key={ep.id}
              whileHover={{ y: -6, scale: 1.015 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              onClick={() => onWatchEpisode(ep)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onWatchEpisode(ep);
                }
              }}
              role="button"
              tabIndex={0}
              data-episode-id={ep.id}
              className="timeline-card-item group relative w-[290px] sm:w-[400px] lg:w-[420px] shrink-0 aspect-[4/3] sm:aspect-[16/10] bg-surface-container rounded-xl border border-white/[0.08] overflow-hidden cursor-pointer shadow-lg hover:border-primary-container/50 hover:shadow-[0_18px_40px_rgba(229,9,20,0.28)] transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary-container"
            >
              <div className="image-reveal w-full h-full will-change-[clip-path]">
                <div className="image-reveal-img w-full h-full">
                  <ResilientImage
                    src={ep.imageUrl}
                    alt={ep.title}
                    fallbackLabel={ep.title}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              </div>

              {/* Subtle Glass Episode Metadata */}
              <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
                <span className="px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-md border border-white/10 text-on-surface text-[11px] font-mono tabular-nums">
                  {ep.code}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-black/65 backdrop-blur-md border border-white/10 text-primary text-[11px] font-mono font-semibold tabular-nums">
                  {ep.year}
                </span>
              </div>

              {/* Half Shadow Slider Hover State (Always legible on mobile touch) */}
              <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/90 to-transparent translate-y-0 sm:translate-y-[52%] sm:group-hover:translate-y-0 transition-transform duration-300 ease-out flex flex-col justify-end p-3.5 sm:p-5 z-20">
                <span className="text-[10.5px] sm:text-[11px] font-mono text-primary font-semibold tracking-wider uppercase truncate">
                  {ep.dateLocation}
                </span>
                <h3 className="font-headline-md text-[16px] sm:text-[20px] leading-snug text-on-surface font-bold mt-0.5 line-clamp-1 sm:line-clamp-2">
                  {ep.title}
                </h3>
                <p className="text-[12px] sm:text-[13px] text-on-surface-variant line-clamp-2 mt-1 leading-relaxed">
                  {ep.synopsis}
                </p>
                <div className="flex items-center justify-between gap-2 pt-2 sm:pt-3 mt-2 sm:mt-2.5 border-t border-white/10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-300">
                  <span className="text-[11px] font-mono text-on-surface/75 flex items-center gap-1 min-w-0 truncate">
                    <span className="material-symbols-outlined text-[14px] shrink-0">location_on</span>
                    <span className="truncate">{ep.location}</span>
                  </span>
                  <span className="px-2.5 sm:px-3 py-1 bg-primary-container text-on-primary-container rounded-md text-[11px] font-bold flex items-center gap-1 shrink-0 whitespace-nowrap">
                    <span className="material-symbols-outlined text-[14px]">play_circle</span>
                    Buka Cerita
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Horizontal Glide Progress Bar */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-2">
        <div className="w-full h-1 bg-surface-container-high rounded-full overflow-hidden">
          <div
            className="h-full bg-primary-container transition-all duration-100 rounded-full"
            style={{ width: `${Math.max(8, scrollProgress * 100)}%` }}
          />
        </div>
      </div>
    </section>
  );
}
