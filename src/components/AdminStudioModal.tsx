import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CAST_MEMBERS,
  type CastMember,
  type Episode,
  type PolaroidMemory,
} from '../data/squadData';
import { processUploadedImage } from '../utils/imageUpload';
import {
  ZOOM_STEPS,
  getImageZoomClass,
  getObjectPositionClass,
  getOriginClass,
  snapPos,
  snapZoom,
} from '../utils/imageLayout';
import { PersisLogo } from './PersisLogo';
import { ResilientImage } from './ResilientImage';
import { verifyAdminPassword } from '../utils/adminAuth';
import { isSafeHttpUrl, sanitizeExternalHref, sanitizeImageSrc } from '../utils/urlSafety';

interface AdminStudioModalProps {
  isUnlocked: boolean;
  onUnlockSuccess: (proofHex: string) => void;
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
  initialTab?: 'profile' | 'memory' | 'manage';
  initialMemberId?: string;
}

function hasExplicitDangerousScheme(raw: string): boolean {
  const trimmed = raw.trim();
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed) && !isSafeHttpUrl(trimmed);
}

function normalizeInstagramUrl(handleOrUrl: string, currentUrl: string): string {
  const rawUrl = currentUrl.trim();
  if (rawUrl) {
    return sanitizeExternalHref(rawUrl, 'https://instagram.com/');
  }
  const cleanHandle = handleOrUrl.trim().replace(/^@/, '');
  return cleanHandle
    ? `https://instagram.com/${encodeURIComponent(cleanHandle)}`
    : 'https://instagram.com/';
}

function normalizeLinkedinUrl(url: string): string {
  const raw = url.trim();
  if (!raw) return '';
  return sanitizeExternalHref(raw, 'https://linkedin.com/in/');
}

const FOCAL_PRESETS: { label: string; x: number; y: number }[] = [
  { label: 'Kiri Atas', x: 10, y: 10 },
  { label: 'Atas', x: 50, y: 10 },
  { label: 'Kanan Atas', x: 90, y: 10 },
  { label: 'Kiri', x: 10, y: 50 },
  { label: 'Tengah', x: 50, y: 50 },
  { label: 'Kanan', x: 90, y: 50 },
  { label: 'Kiri Bawah', x: 10, y: 90 },
  { label: 'Bawah', x: 50, y: 90 },
  { label: 'Kanan Bawah', x: 90, y: 90 },
];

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
  const [verifyingPassword, setVerifyingPassword] = useState(false);
  const [errorShake, setErrorShake] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [activeTab, setActiveTab] = useState<'profile' | 'memory' | 'manage'>(initialTab);
  const [manageFilter, setManageFilter] = useState<'all' | 'episode' | 'polaroid'>('all');
  const [saveSuccessNote, setSaveSuccessNote] = useState('');

  // Tab 1: Edit Profil state (Nama & Role terkunci semua; Foto khusus Cindy terkunci, tata letak bebas diatur semua)
  const [selectedMemberId, setSelectedMemberId] = useState(
    initialMemberId || members[0]?.id || 'cindy'
  );
  const activeMember = members.find((m) => m.id === selectedMemberId) || members[0];
  const canonicalMember = CAST_MEMBERS.find((m) => m.id === activeMember.id) || activeMember;
  const isCindySelected = activeMember.id === 'cindy';

  const [editBio, setEditBio] = useState(activeMember.bio);
  const [editImageUrl, setEditImageUrl] = useState(activeMember.imageUrl);
  const [editPosX, setEditPosX] = useState<number>(
    snapPos(activeMember.imagePosX, snapPos(canonicalMember.imagePosX, 50))
  );
  const [editPosY, setEditPosY] = useState<number>(
    snapPos(activeMember.imagePosY, snapPos(canonicalMember.imagePosY, 0))
  );
  const [editZoom, setEditZoom] = useState<number>(
    snapZoom(activeMember.imageZoom, snapZoom(canonicalMember.imageZoom, 100))
  );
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
  const successTimerRef = useRef<number | null>(null);

  const showSuccessNote = (msg: string) => {
    setSaveSuccessNote(msg);
    if (successTimerRef.current) {
      window.clearTimeout(successTimerRef.current);
    }
    successTimerRef.current = window.setTimeout(() => {
      setSaveSuccessNote('');
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (successTimerRef.current) {
        window.clearTimeout(successTimerRef.current);
      }
    };
  }, []);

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
    const base = CAST_MEMBERS.find((item) => item.id === selectedMemberId) || m;

    const memberSwitched = lastSyncedMemberIdRef.current !== selectedMemberId;
    const resetCompleted = pendingResetMemberIdRef.current === selectedMemberId;

    if (memberSwitched || resetCompleted) {
      lastSyncedMemberIdRef.current = selectedMemberId;
      pendingResetMemberIdRef.current = null;
      setEditBio(m.bio);
      setEditImageUrl(m.imageUrl);
      setEditPosX(snapPos(m.imagePosX, snapPos(base.imagePosX, 50)));
      setEditPosY(snapPos(m.imagePosY, snapPos(base.imagePosY, 0)));
      setEditZoom(snapZoom(m.imageZoom, snapZoom(base.imageZoom, 100)));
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

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyingPassword) return;
    setVerifyingPassword(true);
    try {
      const proof = await verifyAdminPassword(password);
      if (proof) {
        setErrorMsg('');
        setPassword('');
        onUnlockSuccess(proof);
      } else {
        setErrorMsg('Password salah, coba periksa lagi.');
        setErrorShake(true);
        setTimeout(() => setErrorShake(false), 500);
      }
    } finally {
      setVerifyingPassword(false);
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

    const candidateImageUrl = isCindySelected
      ? activeMember.imageUrl
      : editImageUrl.trim() || activeMember.imageUrl;

    const nextImageUrl = isCindySelected
      ? activeMember.imageUrl
      : sanitizeImageSrc(candidateImageUrl);

    if (!nextImageUrl) {
      setErrorMsg('URL foto tidak valid atau tidak aman. Gunakan upload gambar atau link https://.');
      return;
    }

    if (!isCindySelected && nextImageUrl.length > 540_000) {
      setErrorMsg('Ukuran foto/URL terlalu besar. Upload ulang foto yang lebih kecil.');
      return;
    }

    if (
      hasExplicitDangerousScheme(editInstagramUrl) ||
      (editLinkedinUrl.trim() && hasExplicitDangerousScheme(editLinkedinUrl))
    ) {
      setErrorMsg('Link Instagram atau LinkedIn harus memakai protokol https:// yang valid.');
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
        imagePosX: editPosX,
        imagePosY: editPosY,
        imageZoom: editZoom,
        handle: formattedHandle,
        instagramUrl: normalizeInstagramUrl(formattedHandle, editInstagramUrl),
        linkedinUrl: normalizeLinkedinUrl(editLinkedinUrl),
      });

      if (ok) {
        showSuccessNote(`Perubahan profil ${activeMember.name} berhasil disimpan.`);
      }
    } catch {
      setErrorMsg('Gagal menyimpan ke server. Periksa koneksi atau status login admin lalu coba lagi.');
    }
  };

  const handlePreviewFocalClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;
    setEditPosX(snapPos(rawX, 50));
    setEditPosY(snapPos(rawY, 20));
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

    setActiveTab('manage');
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
    setActiveTab('manage');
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

    const safeMemImageUrl = sanitizeImageSrc(memImageUrl);
    if (!safeMemImageUrl) {
      setErrorMsg('URL foto tidak valid atau tidak aman. Gunakan upload gambar atau link https://.');
      return;
    }

    if (safeMemImageUrl.length > 540_000) {
      setErrorMsg('Ukuran foto/URL terlalu besar. Upload ulang foto yang lebih kecil.');
      return;
    }

    const basePayload = {
      title: memTitle.trim(),
      date: memDate.trim() || 'NOV 2026',
      location: memLocation.trim() || 'Manado, ID',
      caption: memCaption.trim() || memTitle.trim(),
      story: memStory.trim() || memCaption.trim() || memTitle.trim(),
      imageUrl: safeMemImageUrl,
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
          showSuccessNote('Perubahan memori berhasil disimpan dan langsung live.');
        }
        return;
      }

      const saved = await onAddMemory({
        ...basePayload,
        target: memTarget,
      });
      if (saved) {
        resetMemoryForm();
        showSuccessNote('Momen baru berhasil ditambahkan dan langsung live.');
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
        /* PASSWORD-ONLY GATE (CRYPTOGRAPHICALLY VERIFIED AGAINST FIRESTORE RULES) */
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
              disabled={verifyingPassword}
              className="w-full py-3 rounded-xl bg-primary-container hover:bg-tertiary-container disabled:opacity-60 text-on-primary-container font-headline-md text-[14px] font-bold uppercase tracking-wider shadow-[0_8px_24px_rgba(229,9,20,0.35)] transition-colors cursor-pointer"
            >
              {verifyingPassword ? 'Memverifikasi...' : 'Masuk Admin'}
            </motion.button>
          </form>
        </motion.div>
      ) : (
        /* UNLOCKED ADMIN DASHBOARD */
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

          {/* 3 Clear Tabs: Profil, Tambah Memori, Edit / Hapus Memori */}
          <div className="shrink-0 px-4 sm:px-7 py-3 bg-surface-container-low border-b border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-3 gap-1 p-1 bg-surface-container-lowest rounded-xl border border-white/[0.06] w-full sm:w-auto">
              {(
                [
                  {
                    id: 'profile',
                    icon: 'person_edit',
                    label: 'Profil & Foto',
                  },
                  {
                    id: 'memory',
                    icon: 'add_photo_alternate',
                    label: 'Tambah Memori',
                  },
                  {
                    id: 'manage',
                    icon: 'photo_library',
                    label: `Edit / Hapus (${customEpisodes.length + customPolaroids.length})`,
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
                      if (tab.id === 'memory' && editingMemory) {
                        resetMemoryForm();
                      }
                      setSaveSuccessNote('');
                      setErrorMsg('');
                      scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className={`relative px-2.5 sm:px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 text-[12px] sm:text-[13px] font-headline-md font-bold transition-colors cursor-pointer whitespace-nowrap ${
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
                    <span className="material-symbols-outlined text-[17px] relative z-10">
                      {tab.icon}
                    </span>
                    <span className="relative z-10 truncate">{tab.label}</span>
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
                                className={`w-full h-full object-cover ${getObjectPositionClass(m.imagePosX, m.imagePosY)}`}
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
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant">
                            Foto Profil {isCindySelected ? '(Terkunci untuk Cindy)' : ''}
                          </label>
                          {!isCindySelected && editImageUrl !== canonicalMember.imageUrl && (
                            <button
                              type="button"
                              onClick={() => setEditImageUrl(canonicalMember.imageUrl)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:text-on-surface transition-colors cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[14px]">restart_alt</span>
                              <span>Reset Foto Default</span>
                            </button>
                          )}
                        </div>
                        {isCindySelected ? (
                          <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-lowest/70 border border-white/[0.06] text-[12.5px] text-on-surface-variant">
                            <span className="material-symbols-outlined text-[19px] text-primary shrink-0">
                              lock
                            </span>
                            <span>
                              File foto Cindy terkunci agar tidak diganti. Kamu tetap bisa menyesuaikan tata letak &amp; zoom fotonya di bawah ini.
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col sm:flex-row gap-2">
                            <label className="px-4 py-2.5 rounded-xl bg-primary-container hover:bg-tertiary-container text-on-primary-container text-[12.5px] font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shrink-0 shadow-sm">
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
                            <button
                              type="button"
                              onClick={() => setEditImageUrl(canonicalMember.imageUrl)}
                              title="Kembalikan ke foto bawaan"
                              className="px-3 py-2.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                restart_alt
                              </span>
                              <span>Foto Awal</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Tata Letak & Zoom Foto (Tersedia untuk SEMUA 16 anggota termasuk Cindy) */}
                      <div className="rounded-xl bg-surface-container-lowest/70 border border-white/[0.07] p-3.5 sm:p-4 flex flex-col gap-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px] text-primary">
                              crop_free
                            </span>
                            <div>
                              <span className="block text-[12px] font-bold text-on-surface">
                                Tata Letak &amp; Zoom Foto
                              </span>
                              <span className="block text-[11px] text-on-surface-variant">
                                Atur posisi fokus &amp; perbesaran foto di kartu profil, atau klik langsung pada preview.
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditPosX(50);
                                setEditPosY(20);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Fokus Wajah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditPosX(50);
                                setEditPosY(50);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Tengah
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditPosX(snapPos(canonicalMember.imagePosX, 50));
                                setEditPosY(snapPos(canonicalMember.imagePosY, 0));
                                setEditZoom(snapZoom(canonicalMember.imageZoom, 100));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-container-highest border border-white/[0.08] text-on-surface-variant hover:text-on-surface text-[11px] font-semibold transition-colors cursor-pointer"
                            >
                              Reset Posisi
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                          {/* 3x3 Quick Focal Grid */}
                          <div className="sm:col-span-5">
                            <span className="block text-[10.5px] font-mono uppercase text-on-surface-variant mb-1.5">
                              Pilih Titik Fokus Cepat
                            </span>
                            <div className="grid grid-cols-3 gap-1.5">
                              {FOCAL_PRESETS.map((preset) => {
                                const isActivePreset =
                                  editPosX === preset.x && editPosY === preset.y;
                                return (
                                  <button
                                    key={preset.label}
                                    type="button"
                                    onClick={() => {
                                      setEditPosX(preset.x);
                                      setEditPosY(preset.y);
                                    }}
                                    className={`py-1.5 px-1 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer border ${
                                      isActivePreset
                                        ? 'bg-primary-container border-primary-container text-on-primary-container shadow-sm'
                                        : 'bg-surface-container border-white/[0.06] text-on-surface-variant hover:text-on-surface hover:border-white/20'
                                    }`}
                                  >
                                    {preset.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Precision Sliders */}
                          <div className="sm:col-span-7 flex flex-col gap-2.5">
                            <div>
                              <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant mb-1">
                                <span>Kiri ↔ Kanan</span>
                                <span className="text-on-surface font-bold tabular-nums">
                                  {editPosX}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={10}
                                value={editPosX}
                                onChange={(e) => setEditPosX(snapPos(Number(e.target.value), 50))}
                                aria-label="Posisi horizontal foto"
                                className="w-full accent-[#E50914] cursor-pointer"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant mb-1">
                                <span>Atas ↔ Bawah</span>
                                <span className="text-on-surface font-bold tabular-nums">
                                  {editPosY}%
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={10}
                                value={editPosY}
                                onChange={(e) => setEditPosY(snapPos(Number(e.target.value), 20))}
                                aria-label="Posisi vertikal foto"
                                className="w-full accent-[#E50914] cursor-pointer"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-variant mb-1">
                                <span>Zoom Foto</span>
                                <span className="text-on-surface font-bold tabular-nums">
                                  {(editZoom / 100).toFixed(editZoom === 165 ? 2 : 1)}x
                                </span>
                              </div>
                              <input
                                type="range"
                                min={0}
                                max={ZOOM_STEPS.length - 1}
                                step={1}
                                value={Math.max(
                                  0,
                                  ZOOM_STEPS.indexOf(snapZoom(editZoom, 100))
                                )}
                                onChange={(e) => {
                                  const idx = Number(e.target.value);
                                  const nextZoom = ZOOM_STEPS[idx] ?? 100;
                                  setEditZoom(nextZoom);
                                }}
                                aria-label="Zoom foto profil"
                                className="w-full accent-[#E50914] cursor-pointer"
                              />
                            </div>
                          </div>
                        </div>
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
                                  showSuccessNote(
                                    `Profil ${activeMember.name} dikembalikan ke default.`
                                  );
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

                    {/* Live Interactive Preview Column */}
                    <div className="lg:col-span-4 flex flex-col items-center lg:sticky lg:top-0">
                      <div className="w-full max-w-[270px] flex items-center justify-between mb-2">
                        <span className="text-[11px] font-mono uppercase text-primary font-bold">
                          Preview Kartu · {activeMember.name}
                        </span>
                        <span className="text-[10px] font-mono text-on-surface-variant tabular-nums">
                          {editPosX}% · {editPosY}% · {(editZoom / 100).toFixed(editZoom === 165 ? 2 : 1)}x
                        </span>
                      </div>
                      <div className="w-full max-w-[270px] bg-surface-container-lowest rounded-xl overflow-hidden border border-white/[0.08] shadow-2xl">
                        <div
                          onClick={handlePreviewFocalClick}
                          title="Klik area foto untuk memindahkan titik fokus"
                          className="relative aspect-[4/5] bg-surface-container-high overflow-hidden cursor-crosshair group"
                        >
                          <div
                            className={`w-full h-full ${getImageZoomClass(editZoom)} ${getOriginClass(editPosX, editPosY)} transition-transform duration-200`}
                          >
                            <ResilientImage
                              src={isCindySelected ? activeMember.imageUrl : editImageUrl}
                              alt={activeMember.name}
                              className={`w-full h-full object-cover ${getObjectPositionClass(editPosX, editPosY)}`}
                            />
                          </div>
                          <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-transparent to-transparent pointer-events-none" />
                          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-surface-container-lowest/75 backdrop-blur-md text-[10px] font-mono text-on-surface/85 pointer-events-none flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px] text-primary">
                              touch_app
                            </span>
                            <span>Klik foto atur fokus</span>
                          </div>
                          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2 pointer-events-none">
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
              ) : activeTab === 'memory' ? (
                /* TAB 2: TAMBAH MEMORIES BARU */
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
                    <div>
                      <h3 className="font-headline-md text-[17px] text-on-surface font-bold">
                        Tambah Foto Memories Baru
                      </h3>
                      <p className="text-[12px] text-on-surface-variant">
                        Foto baru otomatis muncul di bagian Memories dan/atau Timeline Galeri.
                      </p>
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
                        add_photo_alternate
                      </span>
                      <span>{isSavingCloud ? 'Menyimpan...' : 'Tambahkan ke Peksis 25'}</span>
                    </motion.button>
                  </form>

                  {/* Live Preview */}
                  <div className="lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-0">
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

                    {(customPolaroids.length > 0 || customEpisodes.length > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('manage');
                          scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full py-2.5 px-4 rounded-xl bg-surface-container-low hover:bg-surface-container-high border border-white/[0.08] text-[12.5px] font-semibold text-on-surface flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-[18px] text-primary">
                            photo_library
                          </span>
                          <span>
                            Kelola {customEpisodes.length + customPolaroids.length} memori yang
                            terupload
                          </span>
                        </span>
                        <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                          arrow_forward
                        </span>
                      </button>
                    )}
                  </div>
                </motion.div>
              ) : (
                /* TAB 3: EDIT / HAPUS MEMORI TERUPLOAD */
                <motion.div
                  key="tab-manage"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.2 }}
                  className="flex flex-col gap-5"
                >
                  {editingMemory ? (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      <form
                        onSubmit={handleCreateOrUpdateMemory}
                        className="lg:col-span-7 flex flex-col gap-4 bg-surface-container-low/50 border border-white/[0.06] rounded-xl p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                          <div>
                            <h3 className="font-headline-md text-[17px] text-on-surface font-bold">
                              Edit Memori Terupload
                            </h3>
                            <p className="text-[12px] text-on-surface-variant">
                              Mengedit {editingMemory.kind === 'polaroid' ? 'Polaroid' : 'Timeline'}
                              : {memTitle || 'Memori'}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={resetMemoryForm}
                            className="px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              arrow_back
                            </span>
                            <span>Kembali ke Daftar</span>
                          </button>
                        </div>

                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1.5">
                            1. Ganti / Edit Foto Momen *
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
                              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-mono uppercase text-on-surface-variant mb-1">
                            Lokasi
                          </label>
                          <input
                            type="text"
                            maxLength={80}
                            value={memLocation}
                            onChange={(e) => setMemLocation(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-white/[0.08] focus:border-primary-container text-on-surface text-[13.5px] focus:outline-none transition-colors"
                          />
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

                        <div className="flex flex-wrap items-center gap-2.5 pt-1">
                          <motion.button
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            type="submit"
                            disabled={isSavingCloud || uploadingMemImg}
                            className="flex-1 min-w-[180px] py-3 px-4 rounded-xl bg-primary-container hover:bg-tertiary-container disabled:opacity-50 text-on-primary-container font-headline-md text-[14px] font-bold uppercase tracking-wider shadow-lg transition-colors cursor-pointer flex items-center justify-center gap-2"
                          >
                            <span className="material-symbols-outlined text-[18px]">save</span>
                            <span>
                              {isSavingCloud ? 'Menyimpan...' : 'Simpan Perubahan Memori'}
                            </span>
                          </motion.button>
                          <button
                            type="button"
                            onClick={resetMemoryForm}
                            className="py-3 px-4 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface-variant hover:text-on-surface text-[12.5px] font-semibold cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </form>

                      <div className="lg:col-span-5 flex flex-col gap-3 lg:sticky lg:top-0">
                        <span className="block text-[11px] font-mono uppercase text-primary font-bold">
                          Preview Perubahan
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
                              {memTitle || 'Judul Momen'}
                            </h4>
                            <p className="text-[11px] text-on-surface-variant line-clamp-1">
                              {memCaption || 'Deskripsi singkat momen'}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Header + Category Filter */}
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low/60 border border-white/[0.06] rounded-xl p-3.5 sm:p-4">
                        <div>
                          <h3 className="font-headline-md text-[17px] text-on-surface font-bold">
                            Edit &amp; Hapus Memori Terupload
                          </h3>
                          <p className="text-[12px] text-on-surface-variant">
                            Semua foto Polaroid &amp; Timeline yang kamu upload tampil di sini. Edit atau hapus langsung tersimpan ke Firebase.
                          </p>
                        </div>

                        <div className="flex items-center gap-1 p-1 bg-surface-container-lowest rounded-xl border border-white/[0.06]">
                          {(
                            [
                              {
                                id: 'all',
                                label: `Semua (${customEpisodes.length + customPolaroids.length})`,
                              },
                              { id: 'episode', label: `Timeline (${customEpisodes.length})` },
                              { id: 'polaroid', label: `Polaroid (${customPolaroids.length})` },
                            ] as const
                          ).map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setManageFilter(f.id)}
                              className={`px-3 py-1.5 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer ${
                                manageFilter === f.id
                                  ? 'bg-primary-container text-on-primary-container'
                                  : 'text-on-surface-variant hover:text-on-surface'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {customPolaroids.length === 0 && customEpisodes.length === 0 ? (
                        <div className="bg-surface-container-low/40 border border-white/[0.06] rounded-xl py-12 px-6 text-center flex flex-col items-center gap-3">
                          <span className="material-symbols-outlined text-[42px] text-on-surface-variant/60">
                            photo_library
                          </span>
                          <div>
                            <h4 className="font-headline-md text-[16px] text-on-surface font-bold">
                              Belum ada memori yang terupload
                            </h4>
                            <p className="text-[12.5px] text-on-surface-variant mt-1">
                              Tambahkan foto momen baru lewat tab Tambah Memori agar bisa dikelola di sini.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('memory')}
                            className="mt-1 px-4 py-2.5 rounded-xl bg-primary-container hover:bg-tertiary-container text-on-primary-container text-[12.5px] font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              add_photo_alternate
                            </span>
                            <span>Tambah Memori Sekarang</span>
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                          {manageFilter !== 'polaroid' &&
                            customEpisodes.map((ep) => (
                              <div
                                key={ep.id}
                                className="flex flex-col gap-3 p-3.5 rounded-xl bg-surface-container-low/60 border border-white/[0.07] hover:border-white/15 transition-colors"
                              >
                                <div className="flex items-start gap-3">
                                  <ResilientImage
                                    src={ep.imageUrl}
                                    alt={ep.title}
                                    className="w-20 h-16 rounded-lg object-cover shrink-0 bg-surface-container-high"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 text-[10.5px] font-mono text-primary font-bold">
                                      <span>TIMELINE</span>
                                      <span>·</span>
                                      <span className="truncate">{ep.dateLocation || ep.year}</span>
                                    </div>
                                    <h4 className="font-headline-md text-[15px] text-on-surface font-bold truncate mt-0.5">
                                      {ep.title}
                                    </h4>
                                    <p className="text-[12px] text-on-surface-variant line-clamp-2 mt-0.5">
                                      {ep.synopsis}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-white/[0.06]">
                                  {confirmDeleteId === ep.id ? (
                                    <>
                                      <span className="text-[11.5px] text-error mr-auto font-medium">
                                        Yakin hapus memori ini?
                                      </span>
                                      <button
                                        type="button"
                                        disabled={isSavingCloud}
                                        onClick={async () => {
                                          setErrorMsg('');
                                          try {
                                            await onDeleteCustomEpisode(ep.id);
                                            setConfirmDeleteId(null);
                                            showSuccessNote('Memori Timeline berhasil dihapus.');
                                          } catch {
                                            setErrorMsg('Gagal menghapus memori Timeline.');
                                          }
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-error-container text-error text-[12px] font-bold cursor-pointer"
                                      >
                                        Ya, Hapus
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface-variant text-[12px] font-semibold cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleStartEditEpisode(ep)}
                                        className="px-3.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                      >
                                        <span className="material-symbols-outlined text-[16px]">
                                          edit
                                        </span>
                                        <span>Edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(ep.id)}
                                        className="px-3.5 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-error-container text-on-surface-variant hover:text-error border border-white/[0.06] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                      >
                                        <span className="material-symbols-outlined text-[16px]">
                                          delete
                                        </span>
                                        <span>Hapus</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            ))}

                          {manageFilter !== 'episode' &&
                            customPolaroids.map((pol) => (
                              <div
                                key={pol.id}
                                className="flex flex-col gap-3 p-3.5 rounded-xl bg-surface-container-low/60 border border-white/[0.07] hover:border-white/15 transition-colors"
                              >
                                <div className="flex items-start gap-3">
                                  <ResilientImage
                                    src={pol.imageUrl}
                                    alt={pol.title}
                                    className="w-20 h-16 rounded-lg object-cover shrink-0 bg-surface-container-high"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 text-[10.5px] font-mono text-primary font-bold">
                                      <span>POLAROID</span>
                                      <span>·</span>
                                      <span className="truncate">
                                        {pol.date} · {pol.location}
                                      </span>
                                    </div>
                                    <h4 className="font-headline-md text-[15px] text-on-surface font-bold truncate mt-0.5">
                                      {pol.title}
                                    </h4>
                                    <p className="text-[12px] text-on-surface-variant line-clamp-2 mt-0.5">
                                      {pol.caption}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-white/[0.06]">
                                  {confirmDeleteId === pol.id ? (
                                    <>
                                      <span className="text-[11.5px] text-error mr-auto font-medium">
                                        Yakin hapus Polaroid ini?
                                      </span>
                                      <button
                                        type="button"
                                        disabled={isSavingCloud}
                                        onClick={async () => {
                                          setErrorMsg('');
                                          try {
                                            await onDeleteCustomPolaroid(pol.id);
                                            setConfirmDeleteId(null);
                                            showSuccessNote('Polaroid berhasil dihapus.');
                                          } catch {
                                            setErrorMsg('Gagal menghapus Polaroid.');
                                          }
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-error-container text-error text-[12px] font-bold cursor-pointer"
                                      >
                                        Ya, Hapus
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface-variant text-[12px] font-semibold cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleStartEditPolaroid(pol)}
                                        className="px-3.5 py-1.5 rounded-lg bg-surface-container-high hover:bg-primary-container text-on-surface hover:text-on-primary-container text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                      >
                                        <span className="material-symbols-outlined text-[16px]">
                                          edit
                                        </span>
                                        <span>Edit</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(pol.id)}
                                        className="px-3.5 py-1.5 rounded-lg bg-surface-container-lowest hover:bg-error-container text-on-surface-variant hover:text-error border border-white/[0.06] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                                      >
                                        <span className="material-symbols-outlined text-[16px]">
                                          delete
                                        </span>
                                        <span>Hapus</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
