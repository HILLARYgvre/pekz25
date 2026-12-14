import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  type CastMember,
  type Episode,
  type GuestbookMessage,
  type PolaroidMemory,
} from '../data/squadData';
import { ResilientImage } from './ResilientImage';
import {
  getImageZoomClass,
  getObjectPositionClass,
  getOriginClass,
} from '../utils/imageLayout';

interface ModalBackdropProps {
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

function ModalBackdrop({
  onClose,
  children,
  maxWidthClass = 'max-w-3xl',
}: ModalBackdropProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      data-lenis-prevent=""
      data-lenis-prevent-wheel=""
      data-lenis-prevent-touch=""
      className="fixed inset-0 z-50 bg-background/90 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <motion.div
        initial={{ scale: 0.94, y: 16, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.94, y: 16, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
        className={`relative w-full ${maxWidthClass} bg-surface-container rounded-xl shadow-2xl border border-surface-container-highest max-h-[90dvh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-3 right-3 z-30 w-9 h-9 rounded-full bg-surface-container-lowest/80 hover:bg-primary-container text-on-surface hover:text-on-primary-container flex items-center justify-center transition-colors cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
        <div
          data-lenis-prevent=""
          data-lenis-prevent-wheel=""
          data-lenis-prevent-touch=""
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain modal-scrollbar"
        >
          {children}
        </div>
      </motion.div>
    </motion.div>
  );
}

/* 1. TAPE / STORY PLAYER MODAL */
interface TapePlayerModalProps {
  episode: Episode;
  episodes: Episode[];
  onChangeEpisode: (episode: Episode) => void;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
}

export function TapePlayerModal({
  episode,
  episodes,
  onChangeEpisode,
  isSaved,
  onToggleSave,
  onClose,
}: TapePlayerModalProps) {
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(14);

  useEffect(() => {
    setProgress(14);
    setIsPlaying(true);
  }, [episode.id]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => (prev >= 100 ? 0 : prev + 0.8));
    }, 300);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentIdx = Math.max(
    0,
    episodes.findIndex((e) => e.id === episode.id)
  );
  const prevEp = episodes[(currentIdx - 1 + episodes.length) % episodes.length];
  const nextEp = episodes[(currentIdx + 1) % episodes.length];

  return (
    <ModalBackdrop onClose={onClose} maxWidthClass="max-w-4xl">
      {/* Simulated Tape Screen */}
      <div className="relative aspect-video w-full bg-surface-container-lowest overflow-hidden">
        <ResilientImage
          src={episode.imageUrl}
          alt={episode.title}
          fallbackLabel={episode.title}
          className={`w-full h-full object-cover transition-transform duration-1000 ${
            isPlaying ? 'scale-105' : 'scale-100'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/25 to-surface-container-lowest/40" />

        {/* Top Tape Overlay */}
        <div className="absolute top-4 left-4 right-14 flex items-center justify-between">
          <div className="flex items-center gap-2 bg-surface-container-lowest/80 backdrop-blur-md px-3 py-1 rounded">
            <span className="text-[11px] font-mono text-primary font-bold">{episode.code}</span>
            <span className="text-on-surface-variant/50">•</span>
            <span className="text-[11px] font-mono text-on-surface">{episode.duration}</span>
          </div>
          <span className="text-[11px] font-mono text-on-surface/80 bg-surface-container-lowest/75 px-2.5 py-1 rounded">
            {isPlaying ? 'PLAYING ARCHIVE TAPE' : 'PAUSED'}
          </span>
        </div>

        {/* Bottom Scrubber & Controls */}
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 flex flex-col gap-3">
          <div>
            <span className="text-[11px] font-mono text-primary font-bold">
              {episode.dateLocation}
            </span>
            <h3 className="font-headline-xl text-[28px] sm:text-[36px] text-on-surface uppercase leading-none mt-1">
              {episode.title}
            </h3>
          </div>

          {/* Scrubber Bar */}
          <div className="flex items-center gap-3">
            <div
              className="flex-1 h-1.5 bg-surface-container-highest rounded-full overflow-hidden cursor-pointer"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(
                  0,
                  Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)
                );
                setProgress(pct);
              }}
            >
              <div
                className="h-full bg-primary-container transition-all duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-[11px] font-mono text-on-surface-variant tabular-nums">
              {Math.round(progress)}%
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="flex items-center gap-1.5 px-4 py-2 rounded bg-on-surface text-surface-container-lowest font-label-action text-[13px] font-bold hover:bg-on-surface/90 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isPlaying ? 'pause' : 'play_arrow'}
                </span>
                <span>{isPlaying ? 'Pause' : 'Resume'}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeEpisode(prevEp)}
                className="px-3 py-2 rounded bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-[12px] font-semibold transition-colors cursor-pointer flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">skip_previous</span>
                Prev
              </button>
              <button
                type="button"
                onClick={() => onChangeEpisode(nextEp)}
                className="px-3 py-2 rounded bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-[12px] font-semibold transition-colors cursor-pointer flex items-center gap-1"
              >
                Next
                <span className="material-symbols-outlined text-[16px]">skip_next</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleSave(episode.id)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12px] font-semibold transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                {isSaved ? 'done' : 'add'}
              </span>
              <span>{isSaved ? 'In My List' : 'Save to My List'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Director Notes & Cast in Episode */}
      <div className="p-5 sm:p-6 flex flex-col gap-4 bg-surface-container">
        <p className="text-[14px] text-on-surface/90 leading-relaxed">{episode.directorNote}</p>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-surface-container-high text-[12px]">
          <div className="flex flex-wrap items-center gap-2 text-on-surface-variant">
            <span className="font-mono uppercase text-[11px] text-primary font-bold">
              Featured Squad:
            </span>
            <span>{episode.castNames.join(' · ')}</span>
          </div>
          <span className="font-mono text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px]">location_on</span>
            {episode.location}
          </span>
        </div>
      </div>
    </ModalBackdrop>
  );
}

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

/* 3. CAST MEMBER DOSSIER MODAL */
interface CastDossierModalProps {
  member: CastMember;
  onSelectEpisodeCode: (code: string) => void;
  onEditInStudio: () => void;
  onClose: () => void;
}

export function CastDossierModal({
  member,
  onSelectEpisodeCode,
  onEditInStudio,
  onClose,
}: CastDossierModalProps) {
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
    <ModalBackdrop onClose={onClose} maxWidthClass="max-w-2xl">
      <div className="grid grid-cols-1 sm:grid-cols-5">
        <div className="sm:col-span-2 aspect-[4/5] sm:aspect-auto bg-surface-container-high overflow-hidden">
          <div className={`w-full h-full ${zoomClass} ${originClass}`}>
            <ResilientImage
              src={member.imageUrl}
              alt={member.name}
              fallbackLabel={member.name}
              className={`w-full h-full object-cover ${posClass}`}
            />
          </div>
        </div>
        <div className="sm:col-span-3 p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[11px] font-mono text-primary font-bold uppercase tracking-wider">
              <span>{member.categories.join(' · ')}</span>
            </div>
            <div>
              <h3 className="font-headline-xl text-[36px] text-on-surface uppercase leading-none">
                {member.name}
              </h3>
              {member.role && (
                <p className="text-[13px] text-on-surface-variant font-medium mt-1">
                  {member.role}
                </p>
              )}
            </div>
            <p className="text-[14px] text-on-surface/90 leading-relaxed">{member.bio}</p>

            <div className="pt-2">
              <span className="block text-[11px] font-mono uppercase text-on-surface-variant mb-2">
                Key Episodes
              </span>
              <div className="flex flex-wrap gap-2">
                {member.featuredEpisodes.map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onSelectEpisodeCode(code)}
                    className="px-2.5 py-1 rounded bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[11px] font-mono transition-colors cursor-pointer"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-surface-container-high">
            <button
              type="button"
              onClick={onEditInStudio}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12px] font-semibold transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
              <span>Edit Foto &amp; Profil</span>
            </button>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={igHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary-container text-on-primary-container text-[12px] font-semibold hover:bg-primary-container/90 transition-colors"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3.5 h-3.5 shrink-0"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>{igDisplay}</span>
              </a>
              {hasLinkedin && (
                <a
                  href={linkedinHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high border border-white/10 text-[#70B5F9] hover:text-white text-[12px] font-semibold hover:bg-surface-container-highest transition-colors"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  >
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                  </svg>
                  <span>LinkedIn</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalBackdrop>
  );
}

/* 4. POLAROID MEMORY LIGHTBOX MODAL */
interface PolaroidModalProps {
  memory: PolaroidMemory;
  members: CastMember[];
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onClose: () => void;
}

export function PolaroidLightboxModal({
  memory,
  members,
  isSaved,
  onToggleSave,
  onClose,
}: PolaroidModalProps) {
  const taggedMembers = members.filter((m) => memory.taggedIds.includes(m.id));

  return (
    <ModalBackdrop onClose={onClose} maxWidthClass="max-w-2xl">
      <div className="bg-surface-container p-4 sm:p-6 flex flex-col gap-4">
        <div className="aspect-[16/10] w-full rounded-lg overflow-hidden bg-surface-container-lowest">
          <ResilientImage
            src={memory.imageUrl}
            alt={memory.title}
            fallbackLabel={memory.title}
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-primary font-bold">
              <span>{memory.date}</span>
              <span>•</span>
              <span>{memory.location}</span>
            </div>
            <h3 className="font-headline-lg text-[24px] text-on-surface font-bold mt-0.5">
              {memory.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onToggleSave(memory.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isSaved ? 'done' : 'add'}
            </span>
            <span>{isSaved ? 'Saved' : 'Save Memory'}</span>
          </button>
        </div>
        <p className="text-[14px] text-on-surface/90 leading-relaxed">{memory.story}</p>
        {taggedMembers.length > 0 && (
          <div className="pt-2 border-t border-surface-container-high flex flex-wrap items-center gap-2 text-[12px] text-on-surface-variant">
            <span className="font-mono text-[11px] uppercase text-primary font-bold">
              In Frame:
            </span>
            <span>{taggedMembers.map((m) => m.name).join(' · ')}</span>
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}

/* 5. SEARCH MODAL */
interface SearchModalProps {
  members: CastMember[];
  episodes: Episode[];
  polaroids: PolaroidMemory[];
  messages: GuestbookMessage[];
  onClose: () => void;
  onSelectMember: (m: CastMember) => void;
  onSelectEpisode: (e: Episode) => void;
  onSelectMemory: (p: PolaroidMemory) => void;
  onJumpToMessages: () => void;
}

export function SearchModal({
  members,
  episodes,
  polaroids,
  messages,
  onClose,
  onSelectMember,
  onSelectEpisode,
  onSelectMemory,
  onJumpToMessages,
}: SearchModalProps) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const matchingMembers = q
    ? members.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.role.toLowerCase().includes(q) ||
          m.bio.toLowerCase().includes(q) ||
          m.handle.toLowerCase().includes(q)
      )
    : members.slice(0, 4);

  const matchingEpisodes = q
    ? episodes.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.location.toLowerCase().includes(q) ||
          e.synopsis.toLowerCase().includes(q)
      )
    : episodes.slice(0, 3);

  const matchingMemories = q
    ? polaroids.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.caption.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q)
      )
    : [];

  const matchingMessages = q
    ? messages.filter(
        (m) =>
          m.author.toLowerCase().includes(q) ||
          m.text.toLowerCase().includes(q)
      )
    : [];

  const noResults =
    q.length > 0 &&
    matchingMembers.length === 0 &&
    matchingEpisodes.length === 0 &&
    matchingMemories.length === 0 &&
    matchingMessages.length === 0;

  return (
    <ModalBackdrop onClose={onClose} maxWidthClass="max-w-2xl">
      <div className="p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center gap-3 pr-10 border-b border-surface-container-high pb-3">
          <span className="material-symbols-outlined text-primary-container text-[24px]">
            search
          </span>
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari anggota, foto, atau momen..."
            className="w-full bg-transparent text-on-surface placeholder:text-on-surface-variant/60 text-[16px] focus:outline-none"
          />
        </div>

        {noResults && (
          <p className="text-[14px] text-on-surface-variant py-6 text-center">
            Tidak ditemukan hasil untuk “{query}”. Coba “Cindy”, “Adrian”, “Adel”, atau “Graduation”.
          </p>
        )}

        {matchingMembers.length > 0 && (
          <div>
            <h4 className="font-mono text-[11px] uppercase text-primary font-bold mb-2">
              {q ? 'Anggota' : 'Anggota Peksis 25'}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {matchingMembers.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectMember(m);
                  }}
                  className="flex items-center gap-3 p-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded overflow-hidden shrink-0 bg-surface-container-lowest">
                    <div
                      className={`w-full h-full ${getImageZoomClass(m.imageZoom)} ${getOriginClass(m.imagePosX, m.imagePosY)}`}
                    >
                      <ResilientImage
                        src={m.imageUrl}
                        alt={m.name}
                        className={`w-full h-full object-cover ${getObjectPositionClass(m.imagePosX, m.imagePosY)}`}
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-on-surface truncate">{m.name}</div>
                    <div className="text-[12px] text-on-surface-variant truncate">
                      {m.role} · {m.handle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {matchingEpisodes.length > 0 && (
          <div>
            <h4 className="font-mono text-[11px] uppercase text-primary font-bold mb-2">
              {q ? 'Episode Tapes' : 'Featured Episodes'}
            </h4>
            <div className="flex flex-col gap-2">
              {matchingEpisodes.map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectEpisode(ep);
                  }}
                  className="flex items-center gap-3 p-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors cursor-pointer"
                >
                  <ResilientImage
                    src={ep.imageUrl}
                    alt={ep.title}
                    className="w-16 h-10 rounded object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-on-surface truncate">{ep.title}</div>
                    <div className="text-[11px] font-mono text-on-surface-variant truncate">
                      {ep.code} · {ep.location}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {matchingMemories.length > 0 && (
          <div>
            <h4 className="font-mono text-[11px] uppercase text-primary font-bold mb-2">
              Polaroids
            </h4>
            <div className="flex flex-col gap-2">
              {matchingMemories.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectMemory(p);
                  }}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors cursor-pointer"
                >
                  <span className="text-[14px] font-semibold text-on-surface">{p.title}</span>
                  <span className="text-[11px] font-mono text-primary">{p.date}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {matchingMessages.length > 0 && (
          <div>
            <h4 className="font-mono text-[11px] uppercase text-primary font-bold mb-2">
              Dinding Pesan
            </h4>
            <div className="flex flex-col gap-2">
              {matchingMessages.map((msg) => (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => {
                    onClose();
                    onJumpToMessages();
                  }}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-left transition-colors cursor-pointer"
                >
                  <span className="text-[14px] font-medium text-on-surface truncate">
                    “{msg.text}”
                  </span>
                  <span className="text-[11px] font-mono text-primary shrink-0">
                    — {msg.author}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}

/* 7. MY LIST MODAL */
interface MyListModalProps {
  savedIds: string[];
  episodes: Episode[];
  polaroids: PolaroidMemory[];
  seriesSaved: boolean;
  onToggleSeries: () => void;
  onRemoveItem: (id: string) => void;
  onWatchEpisode: (ep: Episode) => void;
  onViewMemory: (mem: PolaroidMemory) => void;
  onClose: () => void;
}

export function MyListModal({
  savedIds,
  episodes,
  polaroids,
  seriesSaved,
  onToggleSeries,
  onRemoveItem,
  onWatchEpisode,
  onViewMemory,
  onClose,
}: MyListModalProps) {
  const savedEpisodes = episodes.filter((e) => savedIds.includes(e.id));
  const savedMemories = polaroids.filter((p) => savedIds.includes(p.id));
  const isEmpty = !seriesSaved && savedEpisodes.length === 0 && savedMemories.length === 0;

  return (
    <ModalBackdrop onClose={onClose} maxWidthClass="max-w-2xl">
      <div className="p-6 flex flex-col gap-4">
        <div className="pr-8">
          <span className="text-[11px] font-mono uppercase text-primary font-bold">
            Squad Watchlist
          </span>
          <h3 className="font-headline-xl text-[32px] text-on-surface uppercase leading-none mt-1">
            My Saved Archives
          </h3>
        </div>

        {isEmpty ? (
          <div className="py-10 text-center flex flex-col items-center gap-2 text-on-surface-variant">
            <span className="material-symbols-outlined text-[40px] text-surface-variant">
              bookmark_add
            </span>
            <p className="text-[14px]">
              Your watchlist is empty. Click the <strong>+</strong> button on the series hero, any
              episode tape, or polaroid memory to save it here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {seriesSaved && (
              <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-high">
                <div>
                  <span className="text-[11px] font-mono text-primary font-bold uppercase">
                    Original Series
                  </span>
                  <div className="text-[15px] font-bold text-on-surface">
                    PEKSIS 25 — Always 16 and Soon Reuniting
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleSeries}
                  className="px-3 py-1.5 rounded bg-surface-container hover:bg-primary-container text-on-surface text-[12px] cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            {savedEpisodes.map((ep) => (
              <div
                key={ep.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-container-high"
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onWatchEpisode(ep);
                  }}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                  <ResilientImage
                    src={ep.imageUrl}
                    alt={ep.title}
                    className="w-16 h-10 rounded object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-on-surface truncate">{ep.title}</div>
                    <div className="text-[11px] font-mono text-on-surface-variant">
                      {ep.code} · {ep.location}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(ep.id)}
                  className="px-2.5 py-1 rounded bg-surface-container hover:bg-primary-container text-on-surface text-[12px] cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </div>
            ))}

            {savedMemories.map((mem) => (
              <div
                key={mem.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg bg-surface-container-high"
              >
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewMemory(mem);
                  }}
                  className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                >
                  <ResilientImage
                    src={mem.imageUrl}
                    alt={mem.title}
                    className="w-16 h-10 rounded object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[14px] font-bold text-on-surface truncate">
                      {mem.title}
                    </div>
                    <div className="text-[11px] font-mono text-on-surface-variant">
                      {mem.date} · {mem.location}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveItem(mem.id)}
                  className="px-2.5 py-1 rounded bg-surface-container hover:bg-primary-container text-on-surface text-[12px] cursor-pointer shrink-0"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModalBackdrop>
  );
}
