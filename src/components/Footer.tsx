import { PersisLogo } from './PersisLogo';

export function Footer() {
  return (
    <footer className="w-full bg-surface-container-lowest border-t border-white/[0.06] text-on-surface-variant py-14 relative">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col items-center text-center gap-5">
        <div className="flex flex-col items-center gap-1.5">
          <PersisLogo size="sm" />
          <p className="text-on-surface-variant/80 text-[13px] mt-1">
            Arsip dokumentasi &amp; memori Peksis 25.
          </p>
        </div>

        <a
          href="https://instagram.com/pekspekzz"
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface-container border border-white/10 hover:border-primary-container hover:bg-primary-container text-on-surface hover:text-on-primary-container transition-all duration-300 shadow-lg"
        >
          <span className="material-symbols-outlined text-[18px] text-primary group-hover:text-on-primary-container transition-colors">
            photo_camera
          </span>
          <span className="font-headline-md text-[14px] font-bold tracking-tight">@pekspekzz</span>
          <span className="material-symbols-outlined text-[16px] opacity-75 group-hover:translate-x-0.5 transition-transform">
            arrow_outward
          </span>
        </a>

        <div className="w-full max-w-lg h-px bg-white/[0.06]" />

        <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-[11px] text-on-surface-variant/60">
          <span>© 2025 Peksis 25</span>
          <span aria-hidden="true">·</span>
          <span>28 April 2025</span>
          <span aria-hidden="true">·</span>
          <span>Tujuh Belas — Tulus (Manusia, 2022)</span>
        </div>
      </div>
    </footer>
  );
}
