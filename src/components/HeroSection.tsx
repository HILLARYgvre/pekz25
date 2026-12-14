import { motion } from 'motion/react';
import { HERO_BW_IMAGE_URL } from '../data/squadData';
import { ResilientImage } from './ResilientImage';
import { WordReveal } from './WordReveal';

interface HeroSectionProps {
  onPlayStory: () => void;
  onMoreInfo: () => void;
  isInMyList: boolean;
  onToggleMyList: () => void;
  isMuted: boolean;
  onToggleSound: () => void;
}

export function HeroSection({
  onPlayStory,
  onMoreInfo,
  isInMyList,
  onToggleMyList,
  isMuted,
  onToggleSound,
}: HeroSectionProps) {
  return (
    <section
      id="home"
      className="relative w-full min-h-[100dvh] flex flex-col justify-between md:justify-end pt-16 pb-8 sm:pb-12 md:pb-14 overflow-hidden select-none bg-[#131313]"
    >
      {/* Full-Height Seamless B&W Backdrop (All 16 Members Visible via object-contain, Right-Biased on Desktop) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="relative md:absolute md:top-16 md:bottom-4 md:right-0 md:left-[3%] lg:left-[5%] z-0 pointer-events-none flex items-center justify-center md:justify-end"
      >
        <div
          className="w-full aspect-[16/9] md:aspect-auto md:h-full flex items-center justify-center md:justify-end"
          style={{
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, black 4%, black 84%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0.96) 0%, black 4%, black 84%, transparent 100%)',
          }}
        >
          <div
            className="w-full h-full flex items-center justify-center md:justify-end"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.92) 3.5%, black 8%, black 95.5%, transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.92) 3.5%, black 8%, black 95.5%, transparent 100%)',
            }}
          >
            <ResilientImage
              src={HERO_BW_IMAGE_URL}
              alt="Foto hitam putih 365 days Peksis 25 PK & OSIS SMAN 1 Manado"
              fallbackLabel="PEKSIS 25"
              eager
              className="w-full h-full object-contain object-center md:object-[right_35%] grayscale contrast-[1.08] brightness-[0.88] opacity-92"
            />
          </div>
        </div>
      </motion.div>

      {/* Atmospheric Blending Scrims — Keeps Bottom-Left Typography Crisp Without Hiding Group Faces */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 50% 56% at 14% 90%, rgba(19,19,19,0.96) 0%, rgba(19,19,19,0.78) 48%, rgba(19,19,19,0) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-36 md:h-48 z-10 pointer-events-none bg-gradient-to-t from-[#131313] via-[#131313]/75 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 left-12 w-[480px] h-[340px] rounded-full bg-primary-container/[0.11] blur-[140px] z-10 pointer-events-none"
      />

      {/* Left-Aligned Cinema Billboard */}
      <div className="relative z-20 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 -mt-6 sm:-mt-8 md:mt-0 my-auto md:my-0">
        <div className="max-w-xl flex flex-col gap-3 sm:gap-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-[11.5px] font-mono tracking-[0.18em] uppercase text-on-surface-variant"
          >
            <span className="text-primary-container font-semibold">Peksis 25</span>
            <span aria-hidden="true" className="text-on-surface/40">
              ·
            </span>
            <span>PK &amp; OSIS SMAN 1 Manado</span>
          </motion.div>

          <div className="flex flex-col">
            <WordReveal
              as="h1"
              text="PEKSIS 25"
              immediate
              stagger={0.07}
              className="font-display-hero text-[54px] sm:text-[80px] md:text-[98px] tracking-[0.04em] text-on-surface drop-shadow-[0_8px_28px_rgba(0,0,0,0.85)] leading-[0.88]"
            />
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-2">
              <WordReveal
                as="span"
                text="Orang Orang Sukses Amin"
                immediate
                delay={0.14}
                stagger={0.035}
                className="font-headline-md text-[13.5px] sm:text-[16px] md:text-[17px] font-bold text-primary tracking-wide uppercase drop-shadow"
              />
              <span aria-hidden="true" className="text-primary-container font-bold">
                ·
              </span>
              <WordReveal
                as="span"
                text="Always 16 and Soon Reuniting"
                immediate
                delay={0.22}
                stagger={0.035}
                className="font-headline-md text-[13.5px] sm:text-[16px] md:text-[17px] font-medium text-on-surface/95 tracking-wide drop-shadow"
              />
            </div>
          </div>

          {/* Action Controls + Tujuh Belas — Tulus Player */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.3 }}
            className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1"
          >
            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={onPlayStory}
              className="group flex items-center gap-2 px-5 sm:px-6 py-2.5 bg-on-surface text-surface-container-lowest font-headline-md text-[13.5px] sm:text-[15.5px] font-bold rounded-xl hover:bg-on-surface/90 transition-all shadow-xl cursor-pointer whitespace-nowrap shrink-0"
              type="button"
            >
              <span className="material-symbols-outlined text-[21px] sm:text-[23px] group-hover:text-primary-container transition-colors">
                play_arrow
              </span>
              <span>Play Story</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={onMoreInfo}
              className="flex items-center gap-2 px-4 sm:px-5 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 text-on-surface font-headline-md text-[13.5px] sm:text-[15.5px] font-semibold rounded-xl backdrop-blur-md transition-all cursor-pointer whitespace-nowrap shrink-0"
              type="button"
            >
              <span className="material-symbols-outlined text-[19px] sm:text-[20px]">groups</span>
              <span>16 Anggota</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05, y: -1 }}
              whileTap={{ scale: 0.95 }}
              aria-label={isInMyList ? 'Hapus dari My List' : 'Simpan ke My List'}
              onClick={onToggleMyList}
              className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 backdrop-blur-md flex items-center justify-center text-on-surface hover:text-primary-container transition-all cursor-pointer shrink-0"
              type="button"
            >
              <span
                className={`material-symbols-outlined text-[21px] sm:text-[22px] ${
                  isInMyList ? 'text-[#46D369]' : ''
                }`}
              >
                {isInMyList ? 'done' : 'add'}
              </span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.97 }}
              onClick={onToggleSound}
              aria-label={
                isMuted
                  ? 'Putar lagu Tujuh Belas oleh Tulus (Album Manusia, 2022)'
                  : 'Matikan lagu Tujuh Belas oleh Tulus'
              }
              className={`flex items-center gap-2 sm:gap-2.5 px-3.5 sm:px-4 py-2.5 rounded-xl border backdrop-blur-md transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                !isMuted
                  ? 'bg-primary-container/22 border-primary-container/70 text-on-surface shadow-[0_0_24px_rgba(229,9,20,0.28)]'
                  : 'bg-white/10 hover:bg-white/15 border-white/15 text-on-surface-variant hover:text-on-surface'
              }`}
              type="button"
            >
              <span className="material-symbols-outlined text-[19px] sm:text-[20px] text-primary-container">
                {isMuted ? 'play_circle' : 'pause_circle'}
              </span>
              <span className="text-[12px] sm:text-[13px] font-medium">
                {isMuted ? 'Putar: Tujuh Belas — Tulus (2022)' : 'Memutar: Tujuh Belas — Tulus'}
              </span>
              {!isMuted && (
                <span className="flex items-end gap-0.5 h-3.5 ml-0.5" aria-hidden="true">
                  <motion.span
                    animate={{ scaleY: [0.4, 1, 0.5] }}
                    transition={{ duration: 0.65, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-0.5 h-full bg-primary-container origin-bottom rounded-full"
                  />
                  <motion.span
                    animate={{ scaleY: [0.9, 0.35, 0.85] }}
                    transition={{ duration: 0.55, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-0.5 h-full bg-primary-container origin-bottom rounded-full"
                  />
                  <motion.span
                    animate={{ scaleY: [0.5, 0.95, 0.4] }}
                    transition={{ duration: 0.75, repeat: Infinity, ease: 'easeInOut' }}
                    className="w-0.5 h-full bg-primary-container origin-bottom rounded-full"
                  />
                </span>
              )}
            </motion.button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
