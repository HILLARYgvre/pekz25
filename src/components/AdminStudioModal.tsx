import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { CastMember, Episode, PolaroidMemory } from '../data/squadData';
import { processUploadedImage } from '../utils/imageUpload';
import { PersisLogo } from './PersisLogo';
import { ResilientImage } from './ResilientImage';

interface AdminStudioModalProps {
  isUnlocked: boolean;
  onUnlockSuccess: () => void;
  onLock: () => void;
  onClose: () => void;
  isSavingCloud: boolean;
  members: CastMember[];
  onUpdateMember: (updated: CastMember) => Promise<boolean>;
  onResetMember: (memberId: string) => Promise<void>;
  customPolaroids: PolaroidMemory[];
  customEpisodes: Episode[];
  onAddMemory: (payload: {
    title: string;
    date: string;
    location: string;
    caption: string;
    story: string;
    imageUrl: string;
    taggedIds: string[];
    target: 'polaroid' | 'gallery' | 'both';
  }) => Promise<boolean>;
  onUpdateCustomPolaroid: (
    id: string,
    payload: {
      title: string;
      date: string;
      location: string;
      caption: string;
      story: string;
      imageUrl: string;
      taggedIds: string[];
    }
  ) => Promise<boolean>;
  onUpdateCustomEpisode: (
    id: string,
    payload: {
      title: string;
      date: string;
      location: string;
      caption: string;
      story: string;
      imageUrl: string;
      taggedIds: string[];
    }
  ) => Promise<boolean>;
  onDeleteCustomPolaroid: (id: string) => Promise<void>;
  onDeleteCustomEpisode: (id: string) => Promise<void>;
  initialTab?: 'profile' | 'memory';
  initialMemberId?: string;
}

const ADMIN_SECRET = 'cindycantikanjir';

function normalizeInstagramUrl(handleOrUrl: string, currentUrl: string): string {
  const rawUrl = currentUrl.trim();
  if (rawUrl) {
    if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
    if (rawUrl.includes('.')) return `https://${rawUrl}`;
    return `https://instagram.com/${rawUrl.replace(/^@/, '')}`;
  }
  const cleanHandle = handleOrUrl.trim().replace(/^@/, '');
  return cleanHandle ? `https://instagram.com/${cleanHandle}` : 'https://instagram.com/';
}

function normalizeLinkedinUrl(url: string): string {
  const raw = url.trim();
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.includes('.')) return `https://${raw}`;
  return `https://linkedin.com/in/${raw.replace(/^@/, '')}`;
}

export function AdminStudioModal({
  isUnlocked,
  onUnlockSuccess,
  onLock,
  onClose,
  isSavingCloud,
  members,
  onUpdateMember,
  onResetMember,
  customPolaroids,
  customEpisodes,
  onAddMemory,
  onUpdateCustomPolaroid,
  onUpdateCustomEpisode,
  onDeleteCustomPolaroid,
  onDeleteCustomEpisode,
  initialTab = 'profile',
  initialMemberId,
}: AdminStudioModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorShake, setErrorShake] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'profile' | 'memory'>(initialTab);
  const [saveSuccessNote, setSaveSuccessNote] = useState('');

  // Tab 1: Edit Profil state (Nama & Role terkunci semua; Foto khusus Cindy terkunci, lainnya bebas ganti)
  const [selectedMemberId, setSelectedMemberId] = useState(
    initialMemberId || members[0]?.id || 'cindy'
  );
  const activeMember = members.find((m) => m.id === selectedMemberId) || members[0];
  const isCindySelected = activeMember.id === 'cindy';

  const [editBio, setEditBio] = useState(activeMember.bio);
  const [editImageUrl, setEditImageUrl] = useState(activeMember.imageUrl);
  const [editHandle, setEditHandle] = useState(activeMember.handle);
  const [editInstagramUrl, setEditInstagramUrl] = useState(activeMember.instagramUrl);
  const [editLinkedinUrl, setEditLinkedinUrl] = useState(activeMember.linkedinUrl);
  const [uploadingProfileImg, setUploadingProfileImg] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Tab 2: Tambah Memories state
  const [memTitle, setMemTitle] = useState('');
  const [memDate, setMemDate] = useState('NOV 2026');
  const [memLocation, setMemLocation] = useState('');
  const [memCaption, setMemCaption] = useState('');
  const [memStory, setMemStory] = useState('');
  const [memImageUrl, setMemImageUrl] = useState('');
  const [memTarget, setMemTarget] = useState<'polaroid' | 'gallery' | 'both'>('both');
  const [memTaggedIds, setMemTaggedIds] = useState<string[]>(['cindy', 'lim']);
  const [uploadingMemImg, setUploadingMemImg] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingMemory, setEditingMemory] = useState<{
    id: string;
    kind: 'polaroid' | 'episode';
  } | null>(null);

  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const lastSyncedMemberIdRef = useRef<string | null>(null);
  const pendingResetMemberIdRef = useRef<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialMemberId) {
      setSelectedMemberId(initialMemberId);
    }
  }, [initialMemberId]);

  useEffect(() => {
    const m = members.find((item) => item.id === selectedMemberId);
    if (!m) return;

    const memberSwitched = lastSyncedMemberIdRef.current !== selectedMemberId;
    const resetCompleted = pendingResetMemberIdRef.current === selectedMemberId;

    if (memberSwitched || resetCompleted) {
      lastSyncedMemberIdRef.current = selectedMemberId;
      pendingResetMemberIdRef.current = null;
      setEditBio(m.bio);
      setEditImageUrl(m.imageUrl);
      setEditHandle(m.handle);
      setEditInstagramUrl(m.instagramUrl);
      setEditLinkedinUrl(m.linkedinUrl);
      setConfirmReset(false);
      if (memberSwitched) {
        setSaveSuccessNote('');
        setErrorMsg('');
      }
    }
  }, [selectedMemberId, members]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() === ADMIN_SECRET) {
      setErrorMsg('');
      setPassword('');
      onUnlockSuccess();
    } else {
      setErrorMsg('Password salah, coba periksa lagi.');
      setErrorShake(true);
      setTimeout(() => setErrorShake(false), 500);
    }
  };

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isCindySelected) return;
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingProfileImg(true);
    setErrorMsg('');
    try {
      const dataUrl = await processUploadedImage(file, 640);
      setEditImageUrl(dataUrl);
    } catch {
      setErrorMsg('Gagal memproses foto profil.');
    } finally {
      setUploadingProfileImg(false);
    }
  };

  const handleMemImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingMemImg(true);
    setErrorMsg('');
    try {
      const dataUrl = await processUploadedImage(file, 840);
      setMemImageUrl(dataUrl);
    } catch {
      setErrorMsg('Gagal memproses file foto.');
    } finally {
      setUploadingMemImg(false);
    }
  };

  const toggleTaggedMember = (id: string) => {
    setMemTaggedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingCloud) return;
    setErrorMsg('');

    const nextImageUrl = isCindySelected
      ? activeMember.imageUrl
      : editImageUrl.trim() || activeMember.imageUrl;

    if (!isCindySelected && nextImageUrl.length > 540_000) {
      setErrorMsg('Ukuran foto/URL terlalu besar. Upload ulang foto yang lebih kecil.');
      return;
    }

    const formattedHandle = editHandle.trim()
      ? editHandle.trim().startsWith('@')
        ? editHandle.trim()
        : `@${editHandle.trim()}`
      : activeMember.handle;

    try {
      const ok = await onUpdateMember({
        ...activeMember,
        role: activeMember.role,
        bio: editBio.trim() || activeMember.bio,
        imageUrl: nextImageUrl,
        handle: formattedHandle,
        instagramUrl: normalizeInstagramUrl(formattedHandle, editInstagramUrl),
        linkedinUrl: normalizeLinkedinUrl(editLinkedinUrl),
      });

      if (ok) {
        setSaveSuccessNote(`Perubahan profil ${activeMember.name} berhasil disimpan.`);
        window.setTimeout(() => setSaveSuccessNote(''), 4000);
      }
    } catch {
      setErrorMsg('Gagal menyimpan ke server. Periksa koneksi atau ukuran foto lalu coba lagi.');
    }
  };

  const resetMemoryForm = () => {
    setEditingMemory(null);
    setMemTitle('');
    setMemDate('NOV 2026');
    setMemLocation('');
    setMemCaption('');
    setMemStory('');
    setMemImageUrl('');
    setMemTarget('both');
    setMemTaggedIds(['cindy', 'lim']);
  };

  const handleStartEditEpisode = (ep: Episode) => {
    const parsedDate = ep.dateLocation.includes('•')
      ? ep.dateLocation.split('•')[0].trim()
      : ep.year;
    const matchedIds = members
      .filter((m) => ep.castNames.includes(m.name))
      .map((m) => m.id);

    setEditingMemory({ id: ep.id, kind: 'episode' });
    setMemTitle(ep.title);
    setMemDate(parsedDate || 'NOV 2026');
    setMemLocation(ep.location);
    setMemCaption(ep.synopsis);
    setMemStory(ep.directorNote);
    setMemImageUrl(ep.imageUrl);
    setMemTaggedIds(matchedIds);
    setConfirmDeleteId(null);
    setSaveSuccessNote('');
    setErrorMsg('');
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartEditPolaroid = (pol: PolaroidMemory) => {
    setEditingMemory({ id: pol.id, kind: 'polaroid' });
    setMemTitle(pol.title);
    setMemDate(pol.date || 'NOV 2026');
    setMemLocation(pol.location);
    setMemCaption(pol.caption);
    setMemStory(pol.story);
    setMemImageUrl(pol.imageUrl);
    setMemTaggedIds(pol.taggedIds);
    setConfirmDeleteId(null);
    setSaveSuccessNote('');
    setErrorMsg('');
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateOrUpdateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingCloud) return;
    setErrorMsg('');

    if (!memImageUrl.trim() || !memTitle.trim()) {
      setErrorMsg('Pilih/upload foto dan isi judul momen terlebih dahulu.');
      return;
    }

    if (memImageUrl.trim().length > 540_000) {
      setErrorMsg('Ukuran foto/URL terlalu besar. Upload ulang foto yang lebih kecil.');
      return;
    }

    const basePayload = {
      title: memTitle.trim(),
      date: memDate.trim() || 'NOV 2026',
      location: memLocation.trim() || 'Manado, ID',
      caption: memCaption.trim() || memTitle.trim(),
      story: memStory.trim() || memCaption.trim() || memTitle.trim(),
      imageUrl: memImageUrl.trim(),
      taggedIds: memTaggedIds,
    };

    try {
      if (editingMemory) {
        const ok =
          editingMemory.kind === 'polaroid'
            ? await onUpdateCustomPolaroid(editingMemory.id, basePayload)
            : await onUpdateCustomEpisode(editingMemory.id, basePayload);
        if (ok) {
          resetMemoryForm();
          setSaveSuccessNote('Perubahan memori berhasil disimpan dan langsung live.');
          window.setTimeout(() => setSaveSuccessNote(''), 4000);
        }
        return;
      }

      const saved = await onAddMemory({
        ...basePayload,
        target: memTarget,
      });
      if (saved) {
        resetMemoryForm();
        setSaveSuccessNote('Momen baru berhasil ditambahkan dan langsung live.');
        window.setTimeout(() => setSaveSuccessNote(''), 4000);
      }
    } catch {
      setErrorMsg('Gagal menyimpan memori ke server. Periksa koneksi atau ukuran foto lalu coba lagi.');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      data-lenis-prevent=""
      data-lenis-prevent-wheel=""
      data-lenis-prevent-touch=""
      className="fixed inset-0 z-50 bg-background/92 backdrop-blur-2xl flex items-center justify-center p-3 sm:p-6 overflow-y-auto overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Kanal Admin Peksis 25"
    >
      {!isUnlocked ? (
        /* PASSWORD-ONLY GATE */
        <motion.div
          initial={{ scale: 0.92, y: 20, opacity: 0 }}
          animate={
            errorShake
              ? { x: [-10, 10, -8, 8, -4, 4, 0], scale: 1, y: 0, opacity: 1 }
              : { x: 0, scale: 1, y: 0, opacity: 1 }
          }
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="relative w-full max-w-md bg-surface-container rounded-2xl border border-white/[0.08] shadow-[0_24px_80px_rgba(0,0,0,0.65)] p-6 sm:p-8"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-surface-container-high hover:bg-primary-container text-on-surface flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>

          <div className="flex flex-col items-center text-center gap-3 mb-6">
            <PersisLogo size="lg" />
            <h2 className="font-headline-xl text-[32px] text-on-surface uppercase leading-none">
              Kanal Admin
            </h2>
            <p className="text-[13px] text-on-surface-variant leading-relaxed">
              Masukkan password untuk mengelola profil anggota &amp; menambah memories Peksis 25.
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-primary text-[20px]">
                key
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Masukkan password admin..."
                className="w-full pl-11 pr-11 py-3 rounded-xl bg-surface-container-lowest border border-white/[0.1] focus:border-primary-container text-on-surface placeholder:text-on-surface-variant/50 text-[14px] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>

            {errorMsg && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-[12px] text-error font-medium flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">error</span>
                {errorMsg}
              </motion.p>
            )}

            <motion.button
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              className="w-full py-3 rounded-xl bg-primary-container hover:bg-tertiary-container text-on-primary-container font-headline-md text-[14px] font-bold uppercase tracking-wider shadow-[0_8px_24px_rgba(229,9,20,0.35)] transition-colors cursor-pointer"
            >
              Masuk Admin
            </motion.button>
          </form>
        </motion.div>
      ) : (
        /* UNLOCKED USER-FRIENDLY ADMIN DASHBOARD — 2 CLEAN TABS (PROFIL & MEMORIES) */
        <motion.div
          initial={{ scale: 0.95, y: 18, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="relative w-full max-w-5xl bg-surface-container rounded-2xl border border-white/[0.08] shadow-[0_24px_90px_rgba(0,0,0,0.7)] overflow-hidden h-[90dvh] sm:h-auto max-h-[90dvh] min-h-0 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Clean Top Bar */}
          <div className="shrink-0 px-4 sm:px-7 py-3.5 bg-surface-container-lowest border-b border-white/[0.06] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <PersisLogo size="sm" />
              <div className="h-5 w-px bg-white/10 hidden sm:block" />
              <div className="hidden sm:flex flex-col">
                <span className="text-[13px] font-headline-md font-bold text-on-surface leading-tight">
                  Kanal Admin Peksis 25
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  Edit profil anggota &amp; kelola foto memories
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onLock}
                className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">lock</span>
                <span>Kunci</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup kanal admin"
                className="w-9 h-9 rounded-lg bg-surface-container-high hover:bg-primary-container text-on-surface flex items-center justify-center transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          </div>

          {/* 2 Clear Tabs: Profil & Memories */}
          <div className="shrink-0 px-4 sm:px-7 py-3 bg-surface-container-low border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-surface-container-lowest rounded-xl border border-white/[0.06] w-full sm:w-auto">
              {(
                [
                  {
                    id: 'profile',
                    icon: 'person_edit',
                    label: 'Profil Anggota',
                  },
                  {
                    id: 'memory',
                    icon: 'add_photo_alternate',
                    label: 'Memories',
                  },
                ] as const
              ).map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setSaveSuccessNote('');
                      setErrorMsg('');
                      scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`relative px-4 sm:px-5 py-2 rounded-lg flex items-center justify-center gap-2 text-[13px] font-headline-md font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'text-on-primary-container'
                        : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="adminMainTabBg"
                        className="absolute inset-0 bg-primary-container rounded-lg shadow-sm"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      />
                    )}
                    <span className="material-symbols-outlined text-[18px] relative z-10">
                      {tab.icon}
                    </span>
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {saveSuccessNote && (
              <div className="flex items-center gap-1.5 text-[12px] text-[#46D369] font-medium">
                <span className="material-symbols-outlined text-[17px]">check_circle</span>
                <span>{saveSuccessNote}</span>
              </div>
            )}
          </div>

          {/* Scrollable Content */}
          <div
            ref={scrollBodyRef}
            data-lenis-prevent=""
            data-lenis-prevent-wheel=""
            data-lenis-prevent-touch=""
            className="p-4 sm:p-7 overflow-y-auto overscroll-contain flex-1 min-h-0 modal-scrollbar"
          >
            {errorMsg && (
              <div className="mb-4 px-4 py-2.5 rounded-xl bg-error-container/30 border border-error/30 text-[12.5px] text-error flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{errorMsg}</span>
              </div>
            )}

            <AnimatePresence mode="wait">
              {activeTab === 'profile' ? (
                /* TAB 1: PROFIL ANGGOTA */
                <motion.div
                  key="tab-profile"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-6"
                >
                  {/* Step 1: Member Selector */}
                  <div className="bg-surface-container-low/70 border border-white/[0.06] rounded-xl p-3.5 sm:p-4">
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="text-[12px] font-semibold text-on-surface">
                        1. Pilih Anggota yang Mau Diedit
                      </span>
                      <span className="text-[11px] text-on-surface-variant">
                        Semua foto bisa diganti kecuali Cindy
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {members.map((m) => {
                        const isSel = m.id === activeMember.id;
                        const isCindy = m.id === 'cindy';
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMemberId(m.id)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[12.5px] font-semibold transition-all cursor-pointer border ${
                              isSel
                                ? 'bg-primary-container border-primary-container text-on-primary-container shadow-md'
                                : 'bg-surface-container-lowest border-white/[0.06] text-on-surface-variant hover:text-on-surface hover:border-white/20'
                            }`}
                          >
                            <span className="w-6 h-6 rounded-full overflow-hidden bg-surface-container-high shrink-0">
                              <ResilientImage
                                src={m.imageUrl}
                                alt={m.name}
                                className="w-full h-full object-cover object-top"
                              />
                            </span>
                            <span>{m.name}</span>
                            {isCindy && (
                              <span
                                className="material-symbols-outlined text-[13px] opacity-80"
                                title="Foto Cindy dikunci"
                              >
                                lock
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Form + Live Card Preview */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <form
                      onSubmit={handleSaveMember}
                      className="lg:col-span-8 flex flex-col gap-4 bg-surface-container-low/50 border border-white/[0.06] rounded-xl p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                        <div>
                          <h3 className="font-headline-md text-[17px] text-on-surface font-bold">
                            2. Edit Profil {activeMember.name}
                          </h3>
                          <p className="text-[12px] text-on-surface-variant">
                            {isCindySelected
                              ? 'Nama, Role, dan foto Cindy terkunci. Kamu bisa edit Bio, Instagram, dan LinkedIn.'
                              : 'Nama dan Role terkunci. Kamu bisa ganti foto, Bio, Instagram, dan LinkedIn.'}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        {/* Locked Name */}
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Nama (Terkunci)
                          </label>
                          <div className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest/70 border border-white/[0.06] text-on-surface/80 text-[13.5px] font-semibold flex items-center justify-between">
                            <span>{activeMember.name}</span>
                            <span className="material-symbols-outlined text-[16px] text-on-surface-variant/60">
                              lock
                            </span>
                          </div>
                        </div>

                        {/* Locked Role */}
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Role / Jabatan (Terkunci)
                          </label>
                          <div className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest/70 border border-white/[0.06] text-on-surface/80 text-[13.5px] font-semibold flex items-center justify-between">
                            <span>{activeMember.role}</span>
                            <span className="material-symbols-outlined text-[16px] text-on-surface-variant/60">
                              lock
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Foto Profil (Locked ONLY for Cindy, Editable for all 15 others) */}
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1.5">
                          Foto Profil {isCindySelected ? '(Terkunci untuk Cindy)' : ''}
                        </label>
                        {isCindySelected ? (
                          <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-lowest/70 border border-white/[0.06] text-[12.5px] text-on-surface-variant">
                            <span className="material-symbols-outlined text-[19px] text-primary shrink-0">
                              lock
                            </span>
                            <span>
                              Foto profil Cindy dikunci agar tidak bisa diubah. Pilih anggota lain di atas untuk mengganti foto profil mereka masing-masing.
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row gap-2.5">
                            <label className="px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0">
                              <span className="material-symbols-outlined text-[18px]">
                                photo_camera
                              </span>
                              <span>
                                {uploadingProfileImg ? 'Memproses...' : 'Upload Foto Baru'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleProfileImageUpload}
                                className="hidden"
                              />
                            </label>
                            <input
                              type="text"
                              value={editImageUrl}
                              onChange={(e) => setEditImageUrl(e.target.value)}
                              placeholder="Atau tempel link URL foto..."
                              className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13px] focus:outline-none transition-colors"
                            />
                          </div>
                        )}
                      </div>

                      {/* Bio */}
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[11px] font-mono uppercase text-on-surface-variant">
                            Bio Singkat (Tampil di Kartu)
                          </label>
                          <span className="text-[10px] font-mono text-on-surface-variant/60 tabular-nums">
                            {editBio.length}/280
                          </span>
                        </div>
                        <textarea
                          rows={2}
                          maxLength={280}
                          value={editBio}
                          onChange={(e) => setEditBio(e.target.value)}
                          placeholder="Contoh: PK & OSIS 2025 · SMA Negeri 1 Manado."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none resize-none transition-colors"
                        />
                      </div>

                      {/* Instagram */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Username Instagram
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            value={editHandle}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              const prevClean = editHandle.trim().replace(/^@/, '');
                              const nextClean = nextVal.trim().replace(/^@/, '');
                              const currentUrlClean = editInstagramUrl.trim().replace(/\/+$/, '');
                              if (
                                !currentUrlClean ||
                                currentUrlClean === `https://instagram.com/${prevClean}` ||
                                currentUrlClean === `https://www.instagram.com/${prevClean}`
                              ) {
                                setEditInstagramUrl(
                                  nextClean ? `https://instagram.com/${nextClean}` : ''
                                );
                              }
                              setEditHandle(nextVal);
                            }}
                            placeholder="@username"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Link Instagram
                          </label>
                          <input
                            type="text"
                            maxLength={240}
                            value={editInstagramUrl}
                            onChange={(e) => setEditInstagramUrl(e.target.value)}
                            placeholder="https://instagram.com/username"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                          />
                        </div>
                      </div>

                      {/* LinkedIn */}
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Link LinkedIn (Opsional)
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={editLinkedinUrl}
                          onChange={(e) => setEditLinkedinUrl(e.target.value)}
                          placeholder="Kosongkan jika belum ada, atau isi https://linkedin.com/in/username"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                        />
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <motion.button
                          whileHover={{ scale: 1.015 }}
                          whileTap={{ scale: 0.98 }}
                          type="submit"
                          disabled={isSavingCloud || uploadingProfileImg}
                          className="flex-1 min-w-[180px] py-3 px-5 rounded-xl bg-primary-container hover:bg-tertiary-container disabled:opacity-50 text-on-primary-container font-headline-md text-[14px] font-bold uppercase tracking-wider shadow-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-[18px]">save</span>
                          <span>
                            {isSavingCloud
                              ? 'Menyimpan...'
                              : `Simpan Profil ${activeMember.name}`}
                          </span>
                        </motion.button>

                        {!confirmReset ? (
                          <button
                            type="button"
                            disabled={isSavingCloud}
                            onClick={() => setConfirmReset(true)}
                            className="py-3 px-4 rounded-xl bg-surface-container-lowest hover:bg-surface-container-high border border-white/[0.06] text-on-surface-variant hover:text-on-surface text-[12.5px] font-semibold transition-colors cursor-pointer"
                          >
                            Reset Default
                          </button>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isSavingCloud}
                              onClick={async () => {
                                setErrorMsg('');
                                pendingResetMemberIdRef.current = activeMember.id;
                                try {
                                  await onResetMember(activeMember.id);
                                  setConfirmReset(false);
                                  setSaveSuccessNote(
                                    `Profil ${activeMember.name} dikembalikan ke default.`
                                  );
                                  window.setTimeout(() => setSaveSuccessNote(''), 4000);
                                } catch {
                                  pendingResetMemberIdRef.current = null;
                                  setErrorMsg('Gagal mereset profil ke default.');
                                }
                              }}
                              className="py-3 px-3.5 rounded-xl bg-error-container text-error text-[12px] font-bold cursor-pointer"
                            >
                              Ya, Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmReset(false)}
                              className="py-3 px-3 rounded-xl bg-surface-container-high text-on-surface-variant text-[12px] cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        )}
                      </div>
                    </form>

                    {/* Live Preview Column */}
                    <div className="lg:col-span-4 flex flex-col items-center lg:sticky lg:top-0">
                      <span className="self-start text-[11px] font-mono uppercase text-primary font-bold mb-2">
                        Preview Kartu · {activeMember.name}
                      </span>
                      <div className="w-full max-w-[270px] bg-surface-container-lowest rounded-xl overflow-hidden border border-white/[0.08] shadow-2xl">
                        <div className="relative aspect-[4/5] bg-surface-container-high">
                          <ResilientImage
                            src={isCindySelected ? activeMember.imageUrl : editImageUrl}
                            alt={activeMember.name}
                            className="w-full h-full object-cover object-top"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-transparent to-transparent" />
                          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                            <h4 className="font-headline-md text-[20px] text-on-surface font-bold">
                              {activeMember.name}
                            </h4>
                            <span className="text-[11px] font-mono text-primary font-semibold truncate">
                              {activeMember.role}
                            </span>
                          </div>
                        </div>
                        <div className="p-3.5 flex flex-col gap-2.5">
                          <p className="text-[12.5px] text-on-surface-variant line-clamp-2 leading-relaxed">
                            {editBio}
                          </p>
                          <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-[11px] font-mono">
                            <span className="text-on-surface truncate">
                              {editHandle || `@${activeMember.name.toLowerCase()}`}
                            </span>
                            {editLinkedinUrl.trim().length > 0 && (
                              <span className="text-[#70B5F9]">LinkedIn ↗</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                /* TAB 2: MEMORIES (TAMBAH & KELOLA MOMEN BARU) */
                <motion.div
                  key="tab-memory"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                  <form
                    onSubmit={handleCreateOrUpdateMemory}
                    className="lg:col-span-7 flex flex-col gap-4 bg-surface-container-low/50 border border-white/[0.06] rounded-xl p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-headline-md text-[17px] text-on-surface font-bold">
                          {editingMemory ? 'Edit Foto Memories' : 'Tambah Foto Memories Baru'}
                        </h3>
                        <p className="text-[12px] text-on-surface-variant">
                          {editingMemory
                            ? `Sedang mengedit ${editingMemory.kind === 'polaroid' ? 'Polaroid' : 'Timeline'}: ${memTitle || 'Memori'}`
                            : 'Foto baru otomatis muncul di bagian Memories dan/atau Timeline Galeri.'}
                        </p>
                      </div>

                      {editingMemory && (
                        <button
                          type="button"
                          onClick={resetMemoryForm}
                          className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">close</span>
                          <span>Batal Edit</span>
                        </button>
                      )}
                    </div>

                    {/* Photo Picker */}
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1.5">
                        1. Pilih Foto Momen *
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <label className="px-4 py-2.5 rounded-xl bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0">
                          <span className="material-symbols-outlined text-[18px]">upload</span>
                          <span>{uploadingMemImg ? 'Memproses...' : 'Upload Foto'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleMemImageUpload}
                            className="hidden"
                          />
                        </label>
                        <input
                          type="text"
                          required
                          value={memImageUrl}
                          onChange={(e) => setMemImageUrl(e.target.value)}
                          placeholder="Atau tempel link URL foto https://..."
                          className="flex-1 px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13px] focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          2. Judul Momen *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={memTitle}
                          onChange={(e) => setMemTitle(e.target.value)}
                          placeholder="Contoh: Nongkrong Pantai"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Tanggal / Bulan
                        </label>
                        <input
                          type="text"
                          maxLength={32}
                          value={memDate}
                          onChange={(e) => setMemDate(e.target.value)}
                          placeholder="NOV 2026"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Lokasi
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={memLocation}
                          onChange={(e) => setMemLocation(e.target.value)}
                          placeholder="Manado"
                          className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                        />
                      </div>

                      {!editingMemory && (
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Tampilkan Di
                          </label>
                          <div className="grid grid-cols-3 gap-1 p-1 bg-surface-container-lowest rounded-xl border border-white/[0.08]">
                            {(
                              [
                                { id: 'both', label: 'Semua' },
                                { id: 'gallery', label: 'Timeline' },
                                { id: 'polaroid', label: 'Polaroid' },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => setMemTarget(opt.id)}
                                className={`py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                                  memTarget === opt.id
                                    ? 'bg-primary-container text-on-primary-container'
                                    : 'text-on-surface-variant hover:text-on-surface'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                        Caption Singkat
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={memCaption}
                        onChange={(e) => setMemCaption(e.target.value)}
                        placeholder="Deskripsi singkat yang tampil di kartu..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                        Cerita Lengkap
                      </label>
                      <textarea
                        rows={2}
                        maxLength={600}
                        value={memStory}
                        onChange={(e) => setMemStory(e.target.value)}
                        placeholder="Cerita di balik momen ini..."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none resize-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1.5">
                        Tag Anggota yang Ada di Foto
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {members.map((m) => {
                          const tagged = memTaggedIds.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => toggleTaggedMember(m.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                                tagged
                                  ? 'bg-primary-container text-on-primary-container'
                                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-white/[0.06]'
                              }`}
                            >
                              {m.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={isSavingCloud || uploadingMemImg}
                      className="mt-1 py-3 rounded-xl bg-primary-container hover:bg-tertiary-container disabled:opacity-50 text-on-primary-container font-headline-md text-[14px] font-bold uppercase tracking-wider shadow-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {editingMemory ? 'save' : 'add_photo_alternate'}
                      </span>
                      <span>
                        {isSavingCloud
                          ? 'Menyimpan...'
                          : editingMemory
                            ? 'Simpan Perubahan Memori'
                            : 'Tambahkan ke Peksis 25'}
                      </span>
                    </motion.button>
                  </form>

                  {/* Live Preview + Added Memories List */}
                  <div className="lg:col-span-5 flex flex-col gap-5">
                    <div>
                      <span className="block text-[11px] font-mono uppercase text-primary font-bold mb-2">
                        Preview Kartu Momen
                      </span>
                      <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-surface-container-lowest border border-white/[0.08] shadow-xl">
                        {memImageUrl ? (
                          <ResilientImage
                            src={memImageUrl}
                            alt={memTitle || 'Preview'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-on-surface-variant/60 gap-1.5">
                            <span className="material-symbols-outlined text-[36px]">image</span>
                            <span className="text-[12px]">Preview foto muncul di sini</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/60 to-transparent flex flex-col justify-end p-4">
                          <span className="text-[10px] font-mono text-primary font-bold">
                            {memDate || 'NOV 2026'} · {memLocation || 'MANADO, ID'}
                          </span>
                          <h4 className="font-headline-md text-[16px] text-on-surface font-bold">
                            {memTitle || 'Judul Momen Baru'}
                          </h4>
                          <p className="text-[11px] text-on-surface-variant line-clamp-1">
                            {memCaption || 'Deskripsi singkat momen'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-surface-container-low/50 border border-white/[0.06] rounded-xl p-4 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-on-surface">
                          Memories Tambahan
                        </span>
                        <span className="text-[11px] font-mono text-on-surface-variant tabular-nums">
                          {customPolaroids.length + customEpisodes.length} item
                        </span>
                      </div>

                      {customPolaroids.length === 0 && customEpisodes.length === 0 ? (
                        <p className="text-[12px] text-on-surface-variant/75 py-4 text-center">
                          Belum ada foto tambahan. Tambah lewat form di sebelah kiri.
                        </p>
                      ) : (
                        <div className="flex flex-col gap-2">
                          {customEpisodes.map((ep) => (
                            <div
                              key={ep.id}
                              className={`flex items-center justify-between gap-2.5 p-2 rounded-lg bg-surface-container-lowest border text-[12px] ${
                                editingMemory?.id === ep.id
                                  ? 'border-primary-container'
                                  : 'border-white/[0.06]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={ep.imageUrl}
                                  alt={ep.title}
                                  className="w-10 h-10 rounded object-cover shrink-0 bg-surface-container-high"
                                />
                                <div className="min-w-0">
                                  <div className="font-bold text-on-surface truncate">
                                    {ep.title}
                                  </div>
                                  <div className="text-[10px] font-mono text-primary">
                                    Timeline · {ep.year}
                                  </div>
                                </div>
                              </div>

                              {confirmDeleteId === ep.id ? (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={isSavingCloud}
                                    onClick={async () => {
                                      setErrorMsg('');
                                      try {
                                        await onDeleteCustomEpisode(ep.id);
                                        if (editingMemory?.id === ep.id) resetMemoryForm();
                                        setConfirmDeleteId(null);
                                        setSaveSuccessNote('Memori Timeline berhasil dihapus.');
                                        window.setTimeout(() => setSaveSuccessNote(''), 4000);
                                      } catch {
                                        setErrorMsg('Gagal menghapus memori Timeline.');
                                      }
                                    }}
                                    className="px-2 py-1 rounded bg-error-container text-error text-[11px] font-bold cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded bg-surface-container-high text-on-surface-variant text-[11px] cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditEpisode(ep)}
                                    className={`p-1.5 rounded-lg cursor-pointer ${
                                      editingMemory?.id === ep.id
                                        ? 'bg-primary-container text-on-primary-container'
                                        : 'text-on-surface-variant hover:text-primary hover:bg-white/[0.05]'
                                    }`}
                                    title="Edit memori"
                                  >
                                    <span className="material-symbols-outlined text-[17px]">
                                      edit
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(ep.id)}
                                    className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-white/[0.05] cursor-pointer"
                                    title="Hapus"
                                  >
                                    <span className="material-symbols-outlined text-[17px]">
                                      delete
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}

                          {customPolaroids.map((pol) => (
                            <div
                              key={pol.id}
                              className={`flex items-center justify-between gap-2.5 p-2 rounded-lg bg-surface-container-lowest border text-[12px] ${
                                editingMemory?.id === pol.id
                                  ? 'border-primary-container'
                                  : 'border-white/[0.06]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <img
                                  src={pol.imageUrl}
                                  alt={pol.title}
                                  className="w-10 h-10 rounded object-cover shrink-0 bg-surface-container-high"
                                />
                                <div className="min-w-0">
                                  <div className="font-bold text-on-surface truncate">
                                    {pol.title}
                                  </div>
                                  <div className="text-[10px] font-mono text-primary">
                                    Polaroid · {pol.date}
                                  </div>
                                </div>
                              </div>

                              {confirmDeleteId === pol.id ? (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={isSavingCloud}
                                    onClick={async () => {
                                      setErrorMsg('');
                                      try {
                                        await onDeleteCustomPolaroid(pol.id);
                                        if (editingMemory?.id === pol.id) resetMemoryForm();
                                        setConfirmDeleteId(null);
                                        setSaveSuccessNote('Polaroid berhasil dihapus.');
                                        window.setTimeout(() => setSaveSuccessNote(''), 4000);
                                      } catch {
                                        setErrorMsg('Gagal menghapus Polaroid.');
                                      }
                                    }}
                                    className="px-2 py-1 rounded bg-error-container text-error text-[11px] font-bold cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2 py-1 rounded bg-surface-container-high text-on-surface-variant text-[11px] cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleStartEditPolaroid(pol)}
                                    className={`p-1.5 rounded-lg cursor-pointer ${
                                      editingMemory?.id === pol.id
                                        ? 'bg-primary-container text-on-primary-container'
                                        : 'text-on-surface-variant hover:text-primary hover:bg-white/[0.05]'
                                    }`}
                                    title="Edit memori"
                                  >
                                    <span className="material-symbols-outlined text-[17px]">
                                      edit
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(pol.id)}
                                    className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-white/[0.05] cursor-pointer"
                                    title="Hapus"
                                  >
                                    <span className="material-symbols-outlined text-[17px]">
                                      delete
                                    </span>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
