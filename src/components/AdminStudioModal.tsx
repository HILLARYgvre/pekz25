import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { User } from 'firebase/auth';
import type { CastMember, Episode, PolaroidMemory } from '../data/squadData';
import { ADMIN_EMAIL } from '../firebase';
import { processUploadedImage } from '../utils/imageUpload';
import { PersisLogo } from './PersisLogo';
import { ResilientImage } from './ResilientImage';

interface AdminStudioModalProps {
  isUnlocked: boolean;
  onUnlockSuccess: () => void;
  onLock: () => void;
  onClose: () => void;
  firebaseUser: User | null;
  isGoogleAdmin: boolean;
  isSavingCloud: boolean;
  onGoogleSignIn: () => Promise<void>;
  onGoogleSignOut: () => Promise<void>;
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
  onDeleteCustomPolaroid: (id: string) => Promise<void>;
  onDeleteCustomEpisode: (id: string) => Promise<void>;
  initialTab?: 'memory' | 'profile';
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
  firebaseUser,
  isGoogleAdmin,
  isSavingCloud,
  onGoogleSignIn,
  onGoogleSignOut,
  members,
  onUpdateMember,
  onResetMember,
  customPolaroids,
  customEpisodes,
  onAddMemory,
  onDeleteCustomPolaroid,
  onDeleteCustomEpisode,
  initialTab = 'memory',
  initialMemberId,
}: AdminStudioModalProps) {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorShake, setErrorShake] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'memory' | 'profile'>(initialTab);

  // Memory form state
  const [memTitle, setMemTitle] = useState('');
  const [memDate, setMemDate] = useState('NOV 2026');
  const [memLocation, setMemLocation] = useState('');
  const [memCaption, setMemCaption] = useState('');
  const [memStory, setMemStory] = useState('');
  const [memImageUrl, setMemImageUrl] = useState('');
  const [memTarget, setMemTarget] = useState<'polaroid' | 'gallery' | 'both'>('both');
  const [memTaggedIds, setMemTaggedIds] = useState<string[]>(['cindy', 'lim']);
  const [uploadingMemImg, setUploadingMemImg] = useState(false);

  // Member profile editor state (Nama terkunci — hanya Foto, Role, Bio, IG & LinkedIn)
  const [selectedMemberId, setSelectedMemberId] = useState(
    initialMemberId || members[0]?.id || 'cindy'
  );
  const activeMember = members.find((m) => m.id === selectedMemberId) || members[0];
  const [editRole, setEditRole] = useState(activeMember.role);
  const [editBio, setEditBio] = useState(activeMember.bio);
  const [editImageUrl, setEditImageUrl] = useState(activeMember.imageUrl);
  const [editHandle, setEditHandle] = useState(activeMember.handle);
  const [editInstagramUrl, setEditInstagramUrl] = useState(activeMember.instagramUrl);
  const [editLinkedinUrl, setEditLinkedinUrl] = useState(activeMember.linkedinUrl);
  const [uploadingProfileImg, setUploadingProfileImg] = useState(false);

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
    if (m) {
      setEditRole(m.role);
      setEditBio(m.bio);
      setEditImageUrl(m.imageUrl);
      setEditHandle(m.handle);
      setEditInstagramUrl(m.instagramUrl);
      setEditLinkedinUrl(m.linkedinUrl);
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
      setErrorMsg('Kata sandi salah.');
      setErrorShake(true);
      setTimeout(() => setErrorShake(false), 500);
    }
  };

  const handleMemImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMemImg(true);
    try {
      const dataUrl = await processUploadedImage(file, 840);
      setMemImageUrl(dataUrl);
    } catch {
      setErrorMsg('Gagal memproses file foto.');
    } finally {
      setUploadingMemImg(false);
    }
  };

  const handleProfileImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingProfileImg(true);
    try {
      const dataUrl = await processUploadedImage(file, 640);
      setEditImageUrl(dataUrl);
    } catch {
      setErrorMsg('Gagal memproses foto profil.');
    } finally {
      setUploadingProfileImg(false);
    }
  };

  const toggleTaggedMember = (id: string) => {
    setMemTaggedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCreateMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memTitle.trim() || !memImageUrl.trim() || isSavingCloud) return;
    const saved = await onAddMemory({
      title: memTitle.trim(),
      date: memDate.trim() || 'NOV 2026',
      location: memLocation.trim() || 'Manado, ID',
      caption: memCaption.trim() || memTitle.trim(),
      story: memStory.trim() || memCaption.trim() || memTitle.trim(),
      imageUrl: memImageUrl.trim(),
      taggedIds: memTaggedIds,
      target: memTarget,
    });
    if (saved) {
      setMemTitle('');
      setMemLocation('');
      setMemCaption('');
      setMemStory('');
      setMemImageUrl('');
    }
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingCloud) return;
    const formattedHandle = editHandle.trim()
      ? editHandle.trim().startsWith('@')
        ? editHandle.trim()
        : `@${editHandle.trim()}`
      : activeMember.handle;

    // Name is locked (activeMember.name) — Admin can only update photo, role, bio, IG & LinkedIn
    await onUpdateMember({
      ...activeMember,
      role: editRole.trim() || activeMember.role,
      bio: editBio.trim() || activeMember.bio,
      imageUrl: editImageUrl.trim() || activeMember.imageUrl,
      handle: formattedHandle,
      instagramUrl: normalizeInstagramUrl(formattedHandle, editInstagramUrl),
      linkedinUrl: normalizeLinkedinUrl(editLinkedinUrl),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 bg-background/92 backdrop-blur-2xl flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      {!isUnlocked ? (
        /* PASSWORD GATE */
        <motion.div
          initial={{ scale: 0.9, y: 24, opacity: 0 }}
          animate={
            errorShake
              ? { x: [-12, 12, -10, 10, -5, 5, 0], scale: 1, y: 0, opacity: 1 }
              : { x: 0, scale: 1, y: 0, opacity: 1 }
          }
          transition={{ type: 'spring', stiffness: 360, damping: 24 }}
          className="relative w-full max-w-md bg-surface-container rounded-2xl border border-outline-variant/40 shadow-[0_24px_80px_rgba(229,9,20,0.28)] p-6 sm:p-8"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login gate"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-surface-container-high hover:bg-primary-container text-on-surface flex items-center justify-center transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>

          <div className="flex flex-col items-center text-center gap-3 mb-6">
            <motion.div
              animate={{ rotate: [0, -3, 3, 0] }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <PersisLogo size="lg" />
            </motion.div>
            <h2 className="font-headline-xl text-[32px] text-on-surface uppercase leading-none">
              Admin Access
            </h2>
            <p className="text-[13px] text-on-surface-variant">
              Masukkan kata sandi untuk edit foto, role, bio, IG, LinkedIn, atau tambah foto memories.
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-primary text-[20px]">
                lock
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Masukkan kata sandi..."
                className="w-full pl-11 pr-11 py-3 rounded-lg bg-surface-container-lowest border border-outline-variant/60 focus:border-primary-container text-on-surface placeholder:text-on-surface-variant/50 text-[14px] focus:outline-none transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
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
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              type="submit"
              className="w-full py-3 rounded-lg bg-primary-container hover:bg-tertiary-container text-on-primary-container font-headline-md text-[15px] font-bold uppercase tracking-wider shadow-[0_8px_24px_rgba(229,9,20,0.4)] transition-colors cursor-pointer"
            >
              Masuk
            </motion.button>
          </form>
        </motion.div>
      ) : (
        /* UNLOCKED ADMIN STUDIO */
        <motion.div
          initial={{ scale: 0.94, y: 20, opacity: 0 }}
          animate={{ scale: 1, y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          className="relative w-full max-w-5xl bg-surface-container rounded-2xl border border-outline-variant/40 shadow-[0_24px_90px_rgba(229,9,20,0.25)] overflow-hidden my-auto max-h-[90vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Studio Header */}
          <div className="px-5 sm:px-7 py-4 bg-surface-container-lowest border-b border-surface-container-high flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <PersisLogo size="sm" />
              <div className="hidden sm:block h-5 w-px bg-surface-container-high" />
              <span className="text-[12px] font-mono uppercase tracking-wider text-[#46D369] font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[16px]">verified_user</span>
                Studio Terbuka
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onLock}
                className="px-3 py-1.5 rounded bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">lock</span>
                Kunci
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close studio"
                className="w-9 h-9 rounded-full bg-surface-container-high hover:bg-primary-container text-on-surface flex items-center justify-center transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
          </div>

          {/* Firebase Google Admin Sync Banner */}
          <div
            className={`px-5 sm:px-7 py-2.5 border-b flex flex-wrap items-center justify-between gap-3 text-[12px] ${
              isGoogleAdmin
                ? 'bg-[#46D369]/10 border-[#46D369]/25 text-on-surface'
                : 'bg-primary-container/12 border-primary-container/30 text-on-surface'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`material-symbols-outlined text-[18px] shrink-0 ${
                  isGoogleAdmin ? 'text-[#46D369]' : 'text-primary-container'
                }`}
              >
                {isGoogleAdmin ? 'cloud_done' : 'cloud_off'}
              </span>
              {isGoogleAdmin ? (
                <span className="truncate">
                  Tersambung ke Firebase Cloud ({firebaseUser?.email}). Perubahan langsung tampil di semua perangkat.
                </span>
              ) : firebaseUser ? (
                <span>
                  Akun {firebaseUser.email} bukan Admin utama. Masuk dengan{' '}
                  <strong className="font-mono">{ADMIN_EMAIL}</strong> agar bisa menyimpan ke database.
                </span>
              ) : (
                <span>
                  Masuk dengan Google Admin (<strong className="font-mono">{ADMIN_EMAIL}</strong>) agar profil &amp; foto baru tersimpan untuk semua pengunjung.
                </span>
              )}
            </div>

            {isGoogleAdmin ? (
              <button
                type="button"
                onClick={onGoogleSignOut}
                className="px-3 py-1 rounded bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface text-[11px] font-semibold cursor-pointer transition-colors shrink-0"
              >
                Keluar Google
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoogleSignIn}
                className="px-3.5 py-1.5 rounded bg-primary-container hover:bg-tertiary-container text-on-primary-container text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
              >
                <span className="material-symbols-outlined text-[15px]">login</span>
                {firebaseUser ? 'Ganti Akun Google' : 'Masuk Google Admin'}
              </button>
            )}
          </div>

          {/* Animated Tabs */}
          <div className="px-5 sm:px-7 pt-4 bg-surface-container-low border-b border-surface-container-high flex items-center gap-4">
            {(
              [
                {
                  id: 'memory',
                  icon: 'add_photo_alternate',
                  label: 'Tambah Foto Memories',
                },
                {
                  id: 'profile',
                  icon: 'manage_accounts',
                  label: 'Edit Foto, Role, Bio & Sosmed',
                },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative pb-3 px-2 flex items-center gap-2 text-[13px] sm:text-[14px] font-headline-md font-bold transition-colors cursor-pointer ${
                    isActive ? 'text-on-surface' : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] text-primary-container">
                    {tab.icon}
                  </span>
                  <span>{tab.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="adminTabIndicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-container"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Scrollable Body */}
          <div className="p-5 sm:p-7 overflow-y-auto flex-1">
            <AnimatePresence mode="wait">
              {activeTab === 'memory' ? (
                <motion.div
                  key="tab-memory"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22 }}
                  className="grid grid-cols-1 lg:grid-cols-5 gap-6"
                >
                  <form
                    onSubmit={handleCreateMemory}
                    className="lg:col-span-3 flex flex-col gap-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Judul Momen *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={80}
                          value={memTitle}
                          onChange={(e) => setMemTitle(e.target.value)}
                          placeholder="Contoh: Nongkrong Pantai"
                          className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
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
                          className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                          className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Tampilkan Di
                        </label>
                        <select
                          value={memTarget}
                          onChange={(e) =>
                            setMemTarget(e.target.value as 'polaroid' | 'gallery' | 'both')
                          }
                          className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                        >
                          <option value="both">Keduanya (Marquee &amp; Galeri)</option>
                          <option value="gallery">Galeri Horizontal Scroll</option>
                          <option value="polaroid">Polaroid Marquee Feed</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                        Upload Foto atau Tempel URL Foto *
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <label className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0">
                          <span className="material-symbols-outlined text-[18px]">upload</span>
                          <span>{uploadingMemImg ? 'Memproses...' : 'Pilih Foto'}</span>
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
                          placeholder="Atau tempel URL gambar https://..."
                          className="flex-1 px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                        Deskripsi Singkat
                      </label>
                      <input
                        type="text"
                        maxLength={160}
                        value={memCaption}
                        onChange={(e) => setMemCaption(e.target.value)}
                        placeholder="Deskripsi singkat foto..."
                        className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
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
                        placeholder="Cerita di balik foto ini..."
                        className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none resize-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1.5">
                        Tag Anggota
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {members.map((m) => {
                          const tagged = memTaggedIds.includes(m.id);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => toggleTaggedMember(m.id)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                                tagged
                                  ? 'bg-primary-container text-on-primary-container'
                                  : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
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
                      disabled={isSavingCloud || !isGoogleAdmin}
                      className="mt-1 py-3 rounded-lg bg-primary-container hover:bg-tertiary-container disabled:opacity-50 text-on-primary-container font-headline-md text-[14px] font-bold uppercase tracking-wider shadow-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isSavingCloud
                        ? 'Menyimpan ke Cloud...'
                        : isGoogleAdmin
                          ? 'Tambahkan ke Peksis 25'
                          : 'Masuk Google Admin Dulu untuk Tambah'}
                    </motion.button>
                  </form>

                  {/* Live Preview + Custom List */}
                  <div className="lg:col-span-2 flex flex-col gap-4">
                    <div>
                      <span className="block text-[11px] font-mono uppercase text-primary font-bold mb-2">
                        Preview Kartu
                      </span>
                      <div className="relative aspect-[16/10] w-full rounded-lg overflow-hidden bg-surface-container-lowest border border-surface-container-highest shadow-xl">
                        {memImageUrl ? (
                          <ResilientImage
                            src={memImageUrl}
                            alt={memTitle || 'Preview'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-on-surface-variant/60 gap-1">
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
                            {memCaption || 'Deskripsi singkat'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {(customPolaroids.length > 0 || customEpisodes.length > 0) && (
                      <div className="flex flex-col gap-2">
                        <span className="text-[11px] font-mono uppercase text-on-surface-variant font-bold">
                          Memories Ditambahkan ({customPolaroids.length + customEpisodes.length})
                        </span>
                        <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
                          {customEpisodes.map((ep) => (
                            <div
                              key={ep.id}
                              className="flex items-center justify-between gap-2 p-2 rounded bg-surface-container-lowest text-[12px]"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-on-surface truncate">{ep.title}</div>
                                <div className="text-[10px] font-mono text-primary">
                                  Galeri · {ep.year}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!isGoogleAdmin || isSavingCloud}
                                onClick={() => onDeleteCustomEpisode(ep.id)}
                                className="p-1 text-on-surface-variant hover:text-error disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                title="Hapus"
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  delete
                                </span>
                              </button>
                            </div>
                          ))}
                          {customPolaroids.map((pol) => (
                            <div
                              key={pol.id}
                              className="flex items-center justify-between gap-2 p-2 rounded bg-surface-container-lowest text-[12px]"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-on-surface truncate">
                                  {pol.title}
                                </div>
                                <div className="text-[10px] font-mono text-primary">
                                  Marquee · {pol.date}
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={!isGoogleAdmin || isSavingCloud}
                                onClick={() => onDeleteCustomPolaroid(pol.id)}
                                className="p-1 text-on-surface-variant hover:text-error disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                                title="Hapus"
                              >
                                <span className="material-symbols-outlined text-[16px]">
                                  delete
                                </span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                /* TAB 2: EDIT PHOTO, ROLE, BIO, IG & LINKEDIN (NAME IS LOCKED) */
                <motion.div
                  key="tab-profile"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.22 }}
                  className="flex flex-col gap-5"
                >
                  {/* Member Picker */}
                  <div>
                    <span className="block text-[11px] font-mono uppercase text-on-surface-variant mb-2">
                      Pilih Anggota
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {members.map((m) => {
                        const isSel = m.id === activeMember.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setSelectedMemberId(m.id)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                              isSel
                                ? 'bg-primary-container text-on-primary-container shadow-md scale-105'
                                : 'bg-surface-container-lowest text-on-surface-variant hover:text-on-surface'
                            }`}
                          >
                            <span className="w-5 h-5 rounded-full overflow-hidden bg-surface-container-high shrink-0">
                              <ResilientImage
                                src={m.imageUrl}
                                alt={m.name}
                                className="w-full h-full object-cover"
                              />
                            </span>
                            <span>{m.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                    <form
                      onSubmit={handleSaveMember}
                      className="lg:col-span-3 flex flex-col gap-3.5"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Locked Name */}
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Nama Anggota (Terkunci)
                          </label>
                          <div className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest/60 border border-white/[0.06] text-on-surface/75 text-[13px] font-semibold flex items-center justify-between">
                            <span>{activeMember.name}</span>
                            <span className="material-symbols-outlined text-[16px] text-on-surface-variant/60">
                              lock
                            </span>
                          </div>
                        </div>

                        {/* Role */}
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-primary font-bold mb-1">
                            Role
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={editRole}
                            onChange={(e) => setEditRole(e.target.value)}
                            placeholder="Contoh: Ketua PK / Bendahara / Dokumentasi"
                            className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Foto Profil */}
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Ganti Foto Profil (Upload atau URL)
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <label className="px-4 py-2.5 rounded-lg bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0">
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
                            placeholder="URL foto profil..."
                            className="flex-1 px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* Bio */}
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Bio (Tampil di Kartu Anggota)
                        </label>
                        <textarea
                          rows={3}
                          maxLength={280}
                          value={editBio}
                          onChange={(e) => setEditBio(e.target.value)}
                          placeholder="Contoh: PK & OSIS 2025 · SMA Negeri 1 Manado."
                          className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none resize-none"
                        />
                      </div>

                      {/* Instagram Name & Link */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Nama Instagram (@username)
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
                            className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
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
                            className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                          />
                        </div>
                      </div>

                      {/* LinkedIn Link */}
                      <div>
                        <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                          Link LinkedIn
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={editLinkedinUrl}
                          onChange={(e) => setEditLinkedinUrl(e.target.value)}
                          placeholder="https://linkedin.com/in/username"
                          className="w-full px-3 py-2.5 rounded-lg bg-surface-container-lowest border border-outline-variant/40 focus:border-primary-container text-on-surface text-[13px] focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.97 }}
                          type="submit"
                          disabled={isSavingCloud || !isGoogleAdmin}
                          className="flex-1 py-3 px-4 rounded-lg bg-primary-container hover:bg-tertiary-container disabled:opacity-50 text-on-primary-container font-headline-md text-[14px] font-bold uppercase tracking-wider shadow-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          {isSavingCloud
                            ? 'Menyimpan...'
                            : isGoogleAdmin
                              ? `Simpan Profil ${activeMember.name}`
                              : 'Masuk Google Admin Dulu'}
                        </motion.button>
                        <button
                          type="button"
                          disabled={isSavingCloud || !isGoogleAdmin}
                          onClick={() => onResetMember(activeMember.id)}
                          className="py-3 px-4 rounded-lg bg-surface-container-lowest hover:bg-surface-container-high disabled:opacity-40 text-on-surface-variant hover:text-on-surface text-[12px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          Reset Default
                        </button>
                      </div>
                    </form>

                    {/* Live Member Card Preview */}
                    <div className="lg:col-span-2 flex flex-col items-center">
                      <span className="self-start text-[11px] font-mono uppercase text-primary font-bold mb-2">
                        Preview Kartu {activeMember.name}
                      </span>
                      <div className="w-full max-w-[260px] bg-surface-container-lowest rounded-xl overflow-hidden border border-white/[0.08] shadow-2xl">
                        <div className="relative aspect-[4/5] bg-surface-container-high">
                          <ResilientImage
                            src={editImageUrl}
                            alt={activeMember.name}
                            className="w-full h-full object-cover object-top"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-transparent to-transparent" />
                          <div className="absolute bottom-3 left-3.5 right-3.5">
                            <h4 className="font-headline-md text-[20px] text-on-surface font-bold">
                              {activeMember.name}
                            </h4>
                          </div>
                        </div>
                        <div className="p-3.5 flex flex-col gap-2">
                          <span className="text-[11px] font-mono text-primary font-semibold">
                            {editRole}
                          </span>
                          <p className="text-[12px] text-on-surface-variant line-clamp-3">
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
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
