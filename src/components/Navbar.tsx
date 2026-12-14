import { useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useFriendshipCounter } from '../utils/friendshipTime';
import { PersisLogo } from './PersisLogo';

export type NavSectionId =
  | 'home'
  | 'the-squad'
  | 'timeline-gallery'
  | 'memories-and-clips'
  | 'top-moments'
  | 'my-list';

interface NavbarProps {
  activeNav: NavSectionId;
  onNavigate: (section: NavSectionId) => void;
  onOpenSearch: () => void;
  onOpenMyList: () => void;
  onOpenAdmin: () => void;
  isMuted: boolean;
  onToggleSound: () => void;
  myListCount: number;
}

export function Navbar({
  activeNav,
  onNavigate,
  onOpenSearch,
  onOpenMyList,
  onOpenAdmin,
  isMuted,
  onToggleSound,
  myListCount,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { days, hours, minutes, seconds } = useFriendshipCounter();
  const pad = (n: number) => String(n).padStart(2, '0');

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  const navItems: { id: NavSectionId; label: string }[] = [
    { id: 'home', label: 'Home' },
    { id: 'the-squad', label: 'The Squad' },
    { id: 'timeline-gallery', label: 'Timeline' },
    { id: 'memories-and-clips', label: 'Memories' },
    { id: 'top-moments', label: 'Pesan' },
    { id: 'my-list', label: myListCount > 0 ? `My List (${myListCount})` : 'My List' },
  ];

  const handleNavClick = (id: NavSectionId) => {
    setMobileMenuOpen(false);
    if (id === 'my-list') {
      onOpenMyList();
    } else {
      onNavigate(id);
    }
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest/85 backdrop-blur-xl border-b border-white/[0.06] transition-colors duration-300">
      <div className="max-w-[1440px] mx-auto h-16 px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          type="button"
          onClick={onOpenAdmin}
          aria-label="Peksis 25"
          className="focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-container rounded whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PersisLogo size="md" />
        </motion.button>

        {/* Zone 2: Clean Single-Line Navigation */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 font-label-action text-[13px] tracking-[0.04em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-on-surface font-bold'
                    : 'text-on-surface-variant/85 hover:text-on-surface font-semibold'
                }`}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="navActiveUnderline"
                    className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-primary-container rounded-full"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Compact Counter + Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div
            title="Hitungan persahabatan sejak 28 April 2025"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08] font-mono text-[11px] sm:text-[11.5px] tabular-nums text-on-surface-variant whitespace-nowrap shrink-0"
          >
            <span className="font-bold text-on-surface">{days}H</span>
            <span aria-hidden="true" className="text-white/25">
              ·
            </span>
            <span className="text-on-surface">{pad(hours)}</span>
            <span aria-hidden="true" className="text-white/30">
              :
            </span>
            <span className="text-on-surface">{pad(minutes)}</span>
            <span aria-hidden="true" className="text-white/30">
              :
            </span>
            <span className="text-primary-container font-bold">{pad(seconds)}</span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={
              isMuted
                ? 'Putar lagu Tujuh Belas oleh Tulus (Manusia, 2022)'
                : 'Matikan lagu Tujuh Belas oleh Tulus'
            }
            className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
              !isMuted
                ? 'bg-primary-container/15 border-primary-container/50 text-on-surface'
                : 'bg-white/[0.04] border-white/[0.08] text-on-surface-variant hover:text-on-surface hover:bg-white/[0.08]'
            }`}
          >
            <span className="material-symbols-outlined text-[17px] text-primary-container">
              {isMuted ? 'music_note' : 'graphic_eq'}
            </span>
            <span className="hidden xl:inline">Tujuh Belas</span>
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Edit foto dan profil"
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-primary-container border border-white/[0.08] hover:border-primary-container text-on-surface-variant hover:text-on-primary-container text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[16px]">edit_square</span>
            <span className="hidden xl:inline">Edit</span>
          </button>

          <button
            aria-label="Search squad and memories"
            onClick={onOpenSearch}
            className="w-9 h-9 text-on-surface-variant hover:text-on-surface hover:bg-white/[0.06] transition-colors flex items-center justify-center rounded-lg focus-visible:ring-2 focus-visible:ring-primary-container cursor-pointer"
            type="button"
          >
            <span className="material-symbols-outlined text-[21px]">search</span>
          </button>

          <button
            type="button"
            aria-label="Toggle mobile menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[22px]">
              {mobileMenuOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>

      {/* Scroll Progress Hairline */}
      <motion.div
        style={{ scaleX }}
        className="h-[2px] w-full bg-gradient-to-r from-primary-container via-primary to-primary-container origin-left pointer-events-none"
      />

      {mobileMenuOpen && (
        <div className="lg:hidden bg-surface-container-lowest/98 backdrop-blur-xl border-t border-white/[0.06] px-4 sm:px-8 py-4 flex flex-col gap-1.5">
          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`text-left py-2.5 px-3.5 rounded-lg font-label-action text-[13px] uppercase tracking-wider transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container font-bold'
                    : 'text-on-surface-variant hover:bg-white/[0.05] hover:text-on-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              onToggleSound();
              setMobileMenuOpen(false);
            }}
            className="mt-1 text-left py-2.5 px-3.5 rounded-lg bg-white/[0.04] border border-white/[0.08] text-on-surface text-[13px] font-medium flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary-container">
              {isMuted ? 'music_note' : 'graphic_eq'}
            </span>
            <span>
              {isMuted ? 'Putar: Tujuh Belas — Tulus (2022)' : 'Hentikan: Tujuh Belas — Tulus'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenAdmin();
            }}
            className="mt-1 text-left py-2.5 px-3.5 rounded-lg bg-primary-container/15 border border-primary-container/40 text-on-surface text-[13px] font-semibold flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary-container">
              edit_square
            </span>
            <span>Edit Foto, Profil &amp; Memories</span>
          </button>
        </div>
      )}
    </header>
  );
}
