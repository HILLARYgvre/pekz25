import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface WordRevealProps {
  text: string;
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'blockquote';
  delay?: number;
  stagger?: number;
  immediate?: boolean;
}

/**
 * Splits text into words and animates each word smoothly into view via GSAP
 */
export function WordReveal({
  text,
  className = '',
  as: Tag = 'p',
  delay = 0,
  stagger = 0.045,
  immediate = false,
}: WordRevealProps) {
  const containerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const wordEls = el.querySelectorAll('.word-reveal-inner');
    if (prefersReduced || wordEls.length === 0) return;

    const ctx = gsap.context(() => {
      const animVars: gsap.TweenVars = {
        yPercent: 0,
        opacity: 1,
        rotateX: 0,
        duration: 0.72,
        stagger,
        delay,
        ease: 'power3.out',
      };

      if (!immediate) {
        animVars.scrollTrigger = {
          trigger: el,
          start: 'top 88%',
          once: true,
        };
      }

      gsap.fromTo(
        wordEls,
        {
          yPercent: 115,
          opacity: 0,
          rotateX: 20,
        },
        animVars
      );
    }, el);

    return () => ctx.revert();
  }, [text, delay, stagger, immediate]);

  const words = text.split(' ');

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        containerRef.current = node;
      }}
      className={className}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="inline-block overflow-hidden align-bottom mr-[0.26em] last:mr-0"
        >
          <span className="word-reveal-inner inline-block will-change-transform">
            {word}
          </span>
        </span>
      ))}
    </Tag>
  );
}
