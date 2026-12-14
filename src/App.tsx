import { useState, useRef, useCallback, useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence } from 'motion/react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  CAST_MEMBERS,
  EPISODES,
  POLAROID_MEMORIES,
  type CastMember,
  type Episode,
  type GuestbookMessage,
  type PolaroidMemory,
} from './data/squadData';
import { ambientAudio } from './utils/audio';
import { snapPos, snapZoom } from './utils/imageLayout';
import { sanitizeExternalHref, sanitizeImageSrc } from './utils/urlSafety';
import { Navbar, type NavSectionId } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { PolaroidMarquee } from './components/PolaroidMarquee';
import { CastSection } from './components/CastSection';
import { TimelineGallery } from './components/TimelineGallery';
import { FloatingMessagesSection } from './components/FloatingMessagesSection';
import { ManifestoBanner } from './components/ManifestoBanner';
import { Footer } from './components/Footer';
import { AdminStudioModal } from './components/AdminStudioModal';
import {
  CastDossierModal,
  MyListModal,
  PolaroidLightboxModal,
  SearchModal,
  TapePlayerModal,
} from './components/Modals';

gsap.registerPlugin(ScrollTrigger);

const STORAGE_KEYS = {
  SERIES_SAVED: 'persis25_series_saved_v1',
  SAVED_IDS: 'persis25_saved_ids_v1',
  VISITOR_ID: 'peksis25_visitor_id_v1',
  LAST_POST_DAY: 'peksis25_last_post_day_v1',
};

function sanitizeVisitorId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned.length >= 6 ? cleaned : `v-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.VISITOR_ID);
    if (existing) {
      const valid = sanitizeVisitorId(existing);
      if (valid !== existing) localStorage.setItem(STORAGE_KEYS.VISITOR_ID, valid);
      return valid;
    }
    const raw =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    const created = sanitizeVisitorId(raw);
    localStorage.setItem(STORAGE_KEYS.VISITOR_ID, created);
    return created;
  } catch {
    return sanitizeVisitorId(`v-${Date.now()}`);
  }
}

function getTodayWitaKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Makassar',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function formatCreatedAt(val: unknown): string {
  if (val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSectionId>('home');
  const [searchOpen, setSearchOpen] = useState(false);
  const [myListOpen, setMyListOpen] = useState(false);

  // Admin Gate & Studio state (Password-only access verified against Firestore rules via SHA-256 batch proof)
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminProof, setAdminProof] = useState<string | null>(null);
  const isAdminUnlocked = !!adminProof;
  const [isSavingCloud, setIsSavingCloud] = useState(false);

  // Dynamic squad members synced from Firestore `cast_members` overrides
  const [members, setMembers] = useState<CastMember[]>(CAST_MEMBERS);
  const [customPolaroids, setCustomPolaroids] = useState<(PolaroidMemory & { deleted?: boolean })[]>([]);
  const [customEpisodes, setCustomEpisodes] = useState<(Episode & { deleted?: boolean })[]>([]);

  const customPolaroidMap = new Map(customPolaroids.map((p) => [p.id, p]));
  const allPolaroids: PolaroidMemory[] = [
    ...customPolaroids.filter((p) => !p.deleted && !POLAROID_MEMORIES.some((b) => b.id === p.id)),
    ...POLAROID_MEMORIES.map((b) => customPolaroidMap.get(b.id) ?? b).filter(
      (p) => !(p as PolaroidMemory & { deleted?: boolean }).deleted
    ),
  ];

  const customEpisodeMap = new Map(customEpisodes.map((e) => [e.id, e]));
  const allEpisodes: Episode[] = [
    ...EPISODES.map((b) => customEpisodeMap.get(b.id) ?? b).filter(
      (e) => !(e as Episode & { deleted?: boolean }).deleted
    ),
    ...customEpisodes.filter((e) => !e.deleted && !EPISODES.some((b) => b.id === e.id)),
  ];

  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [selectedMember, setSelectedMember] = useState<CastMember | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<PolaroidMemory | null>(null);

  const activeSelectedEpisode = selectedEpisode
    ? allEpisodes.find((e) => e.id === selectedEpisode.id) || null
    : null;
  const activeSelectedMember = selectedMember
    ? members.find((m) => m.id === selectedMember.id) || null
    : null;
  const activeSelectedMemory = selectedMemory
    ? allPolaroids.find((p) => p.id === selectedMemory.id) || null
    : null;

  // Guestbook Floating Messages (1 user / 1 day / 1 message via Firestore)
  const [visitorId] = useState<string>(() => getOrCreateVisitorId());
  const [guestMessages, setGuestMessages] = useState<GuestbookMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [messageSubmitting, setMessageSubmitting] = useState(false);
  const [canPostToday, setCanPostToday] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.LAST_POST_DAY) !== getTodayWitaKey();
    } catch {
      return true;
    }
  });
  const [todayMessage, setTodayMessage] = useState<GuestbookMessage | null>(null);

  const [seriesInMyList, setSeriesInMyList] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SERIES_SAVED) === 'true';
    } catch {
      return false;
    }
  });

  const [savedItemIds, setSavedItemIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SAVED_IDS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [isMuted, setIsMuted] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  // Initialize Lenis Smooth Scroll synced with GSAP ScrollTrigger
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const tickerCallback = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerCallback);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tickerCallback);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis background scroll while any modal is open
  const anyModalOpen =
    searchOpen ||
    myListOpen ||
    adminModalOpen ||
    !!activeSelectedEpisode ||
    !!activeSelectedMember ||
    !!activeSelectedMemory;

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (anyModalOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [anyModalOpen]);

  const createAdminBatch = (proof: string) => {
    const batch = writeBatch(db);
    batch.set(doc(db, 'admin_gate', 'verify'), {
      tokenHash: proof,
      issuedAt: serverTimestamp(),
    });
    return batch;
  };

  // Real-time Firestore listener: Cast Member profile overrides (Cindy's photo is permanently locked)
  useEffect(() => {
    const path = 'cast_members';
    const q = query(collection(db, path), limit(32));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const overrideMap = new Map<string, Partial<CastMember>>();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          overrideMap.set(docSnap.id, {
            role: typeof data.role === 'string' ? data.role : undefined,
            bio: typeof data.bio === 'string' ? data.bio : undefined,
            imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : undefined,
            handle: typeof data.handle === 'string' ? data.handle : undefined,
            instagramUrl: typeof data.instagramUrl === 'string' ? data.instagramUrl : undefined,
            linkedinUrl: typeof data.linkedinUrl === 'string' ? data.linkedinUrl : '',
            imagePosX: typeof data.imagePosX === 'number' ? data.imagePosX : undefined,
            imagePosY: typeof data.imagePosY === 'number' ? data.imagePosY : undefined,
            imageZoom: typeof data.imageZoom === 'number' ? data.imageZoom : undefined,
          });
        });

        setMembers(
          CAST_MEMBERS.map((base) => {
            const ov = overrideMap.get(base.id);
            if (!ov) return base;
            const isCindy = base.id === 'cindy';
            const resolvedBio =
              isCindy && (!ov.bio || ov.bio === 'PK & OSIS 2025 · SMA Negeri 1 Manado.')
                ? base.bio
                : (ov.bio ?? base.bio);
            const resolvedHandle =
              isCindy && (!ov.handle || ov.handle === '@cindy')
                ? base.handle
                : (ov.handle ?? base.handle);
            const resolvedIg =
              isCindy &&
              (!ov.instagramUrl ||
                ov.instagramUrl === 'https://instagram.com/cindy' ||
                ov.instagramUrl === 'https://www.instagram.com/cindy')
                ? base.instagramUrl
                : (ov.instagramUrl ?? base.instagramUrl);
            const resolvedLinkedin =
              isCindy && !ov.linkedinUrl
                ? base.linkedinUrl
                : (ov.linkedinUrl ?? base.linkedinUrl);

            return {
              ...base,
              role: base.role,
              bio: resolvedBio,
              imageUrl: isCindy ? base.imageUrl : (ov.imageUrl ?? base.imageUrl),
              imagePosX: snapPos(ov.imagePosX, snapPos(base.imagePosX, 50)),
              imagePosY: snapPos(ov.imagePosY, snapPos(base.imagePosY, 0)),
              imageZoom: snapZoom(ov.imageZoom, snapZoom(base.imageZoom, 100)),
              handle: resolvedHandle,
              instagramUrl: resolvedIg,
              linkedinUrl: resolvedLinkedin,
              name: base.name,
              categories: base.categories,
            };
          })
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return () => unsub();
  }, []);

  // Real-time Firestore listener: Custom Polaroids
  useEffect(() => {
    const path = 'custom_polaroids';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const items: PolaroidMemory[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title || ''),
            date: String(d.date || ''),
            caption: String(d.caption || ''),
            location: String(d.location || ''),
            imageUrl: String(d.imageUrl || ''),
            story: String(d.story || ''),
            taggedIds: Array.isArray(d.taggedIds) ? d.taggedIds.map(String) : [],
            deleted: d.deleted === true,
          };
        });
        setCustomPolaroids(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return () => unsub();
  }, []);

  // Real-time Firestore listener: Custom Timeline Episodes
  useEffect(() => {
    const path = 'custom_episodes';
    const q = query(collection(db, path), orderBy('createdAt', 'asc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const items: Episode[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            code: String(d.code || ''),
            year: String(d.year || '2026'),
            dateLocation: String(d.dateLocation || ''),
            title: String(d.title || ''),
            synopsis: String(d.synopsis || ''),
            location: String(d.location || ''),
            duration: String(d.duration || '18m'),
            imageUrl: String(d.imageUrl || ''),
            directorNote: String(d.directorNote || ''),
            castNames: Array.isArray(d.castNames) ? d.castNames.map(String) : [],
            deleted: d.deleted === true,
          };
        });
        setCustomEpisodes(items);
        window.setTimeout(() => ScrollTrigger.refresh(), 50);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return () => unsub();
  }, []);

  // Real-time Firestore listener: Floating Guestbook Messages
  useEffect(() => {
    const path = 'guestbook_messages';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const todayKey = getTodayWitaKey();
        const expectedEntryId = `${todayKey}_${visitorId}`;
        let foundToday: GuestbookMessage | null = null;

        const items: GuestbookMessage[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const msg: GuestbookMessage = {
            id: docSnap.id,
            author: String(d.author || ''),
            text: String(d.text || ''),
            dateKey: String(d.dateKey || todayKey),
            createdAt: formatCreatedAt(d.createdAt),
          };
          if (docSnap.id === expectedEntryId) {
            foundToday = msg;
          }
          return msg;
        });

        setGuestMessages(items);
        const localAlreadyPosted = (() => {
          try {
            return localStorage.getItem(STORAGE_KEYS.LAST_POST_DAY) === todayKey;
          } catch {
            return false;
          }
        })();

        if (foundToday) {
          setTodayMessage(foundToday);
          setCanPostToday(false);
          try {
            localStorage.setItem(STORAGE_KEYS.LAST_POST_DAY, todayKey);
          } catch {
            // ignore
          }
        } else {
          setCanPostToday(!localAlreadyPosted);
        }
        setMessagesLoading(false);
      },
      (error) => {
        setMessagesLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return () => {
      unsub();
      ambientAudio.stop();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [visitorId]);

  // Persist local viewer preferences (My List)
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SERIES_SAVED, String(seriesInMyList));
    } catch {
      // ignore
    }
  }, [seriesInMyList]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SAVED_IDS, JSON.stringify(savedItemIds));
    } catch {
      // ignore
    }
  }, [savedItemIds]);

  const handleSubmitGuestMessage = async (author: string, text: string): Promise<boolean> => {
    const todayKey = getTodayWitaKey();
    if (!canPostToday) {
      showToast('Maksimal 1 pesan per hari. Coba lagi besok ya.');
      return false;
    }

    const cleanAuthor = clampString(author, 28);
    const cleanText = clampString(text, 140);
    if (!cleanAuthor || cleanText.length < 2) {
      showToast('Isi nama dan pesan minimal 2 karakter.');
      return false;
    }

    const entryId = `${todayKey}_${visitorId}`;
    const docPath = `guestbook_messages/${entryId}`;
    const docRef = doc(db, 'guestbook_messages', entryId);

    setMessageSubmitting(true);
    try {
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        setCanPostToday(false);
        try {
          localStorage.setItem(STORAGE_KEYS.LAST_POST_DAY, todayKey);
        } catch {
          // ignore
        }
        showToast('Maksimal 1 pesan per hari. Kamu sudah titip pesan hari ini.');
        return false;
      }

      await setDoc(docRef, {
        author: cleanAuthor,
        text: cleanText,
        dateKey: todayKey,
        visitorId,
        createdAt: serverTimestamp(),
      });

      setCanPostToday(false);
      setTodayMessage({
        id: entryId,
        author: cleanAuthor,
        text: cleanText,
        dateKey: todayKey,
        createdAt: new Date().toISOString(),
      });
      try {
        localStorage.setItem(STORAGE_KEYS.LAST_POST_DAY, todayKey);
      } catch {
        // ignore
      }
      showToast('Pesanmu berhasil diterbangkan ke dinding Peksis 25!');
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    } finally {
      setMessageSubmitting(false);
    }
  };

  const handleNavigate = (section: NavSectionId) => {
    setActiveNav(section);
    const idMap: Record<NavSectionId, string> = {
      home: 'home',
      'the-squad': 'squad-cast',
      'timeline-gallery': 'timeline-gallery',
      'memories-and-clips': 'memories-and-clips',
      'top-moments': 'top-moments',
      'my-list': 'home',
    };
    const target = document.getElementById(idMap[section]);
    if (target) {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { offset: -64 });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleToggleSeriesMyList = () => {
    setSeriesInMyList((prev) => {
      const next = !prev;
      showToast(next ? 'Added "Peksis 25" to My List' : 'Removed from My List');
      return next;
    });
  };

  const handleToggleItemSaved = (id: string) => {
    setSavedItemIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
      showToast(exists ? 'Removed from My List' : 'Saved to My List');
      return next;
    });
  };

  const handleToggleSound = () => {
    const playing = ambientAudio.toggle();
    setIsMuted(!playing);
    showToast(
      playing
        ? '♪ Memutar: Tulus — "Tujuh Belas" (Album Manusia, 2022)'
        : 'Lagu dijeda'
    );
  };

  const handleAddMemory = async (payload: {
    title: string;
    date: string;
    location: string;
    caption: string;
    story: string;
    imageUrl: string;
    taggedIds: string[];
    target: 'polaroid' | 'gallery' | 'both';
  }): Promise<boolean> => {
    if (!adminProof) return false;

    const cleanImageUrl = sanitizeImageSrc(clampString(payload.imageUrl, 550000));
    if (!cleanImageUrl) {
      showToast('URL foto tidak valid atau tidak aman.');
      return false;
    }

    const timestamp = Date.now();
    const cleanTitle = clampString(payload.title, 80) || 'Momen Baru';
    const cleanDate = clampString(payload.date.toUpperCase(), 32) || 'NOV 2026';
    const cleanLocation = clampString(payload.location, 80) || 'Manado, ID';
    const cleanCaption = clampString(payload.caption, 160) || cleanTitle;
    const cleanStory = clampString(payload.story, 600) || cleanCaption;
    const cleanTaggedIds = payload.taggedIds.slice(0, 16);

    const taggedNames = members
      .filter((m) => cleanTaggedIds.includes(m.id))
      .map((m) => m.name)
      .slice(0, 16);

    const batch = createAdminBatch(adminProof);
    const paths: string[] = [];

    if (payload.target === 'polaroid' || payload.target === 'both') {
      const polId = `custom-pol-${timestamp}`;
      paths.push(`custom_polaroids/${polId}`);
      batch.set(doc(db, 'custom_polaroids', polId), {
        title: cleanTitle,
        date: cleanDate,
        caption: cleanCaption,
        location: cleanLocation,
        imageUrl: cleanImageUrl,
        story: cleanStory,
        taggedIds: cleanTaggedIds,
        createdAt: serverTimestamp(),
        createdBy: 'admin-studio',
      });
    }

    if (payload.target === 'gallery' || payload.target === 'both') {
      const nextIndex = EPISODES.length + customEpisodes.length + 1;
      const yearMatch = cleanDate.match(/\d{4}/);
      const rawYear = yearMatch ? yearMatch[0] : '2026';
      const cleanYear = clampString(rawYear.length >= 4 ? rawYear : '2026', 16);
      const epId = `custom-ep-${timestamp}`;
      paths.push(`custom_episodes/${epId}`);
      batch.set(doc(db, 'custom_episodes', epId), {
        code: clampString(`S06 • EP ${String(nextIndex).padStart(2, '0')}`, 32),
        year: cleanYear,
        dateLocation: clampString(`${cleanDate} • ${cleanLocation.toUpperCase()}`, 100),
        title: cleanTitle,
        synopsis: clampString(cleanCaption, 240),
        location: cleanLocation,
        duration: '18m',
        imageUrl: cleanImageUrl,
        directorNote: cleanStory,
        castNames: taggedNames.length > 0 ? taggedNames : ['Peksis 25 Squad'],
        createdAt: serverTimestamp(),
        createdBy: 'admin-studio',
      });
    }

    setIsSavingCloud(true);
    try {
      await batch.commit();
      showToast(`Momen "${cleanTitle}" berhasil ditambahkan!`);
      return true;
    } catch (err) {
      showToast('Gagal menambahkan momen');
      handleFirestoreError(err, OperationType.CREATE, paths.join(', '));
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleUpdateMember = async (updated: CastMember): Promise<boolean> => {
    if (!adminProof) return false;

    const canonical = CAST_MEMBERS.find((m) => m.id === updated.id);
    const rawLockedImageUrl =
      updated.id === 'cindy' && canonical ? canonical.imageUrl : updated.imageUrl;
    const safeImageUrl = sanitizeImageSrc(clampString(rawLockedImageUrl, 550000));
    if (!safeImageUrl) {
      showToast('URL foto tidak valid atau tidak aman.');
      return false;
    }

    const safeInstagramUrl = sanitizeExternalHref(
      clampString(updated.instagramUrl, 240),
      'https://instagram.com/'
    );
    const safeLinkedinUrl = updated.linkedinUrl.trim()
      ? sanitizeExternalHref(clampString(updated.linkedinUrl, 240), 'https://linkedin.com/in/')
      : '';

    const lockedRole = canonical ? canonical.role : updated.role;
    const posX = snapPos(updated.imagePosX, snapPos(canonical?.imagePosX, 50));
    const posY = snapPos(updated.imagePosY, snapPos(canonical?.imagePosY, 0));
    const zoom = snapZoom(updated.imageZoom, snapZoom(canonical?.imageZoom, 100));

    const path = `cast_members/${updated.id}`;
    setIsSavingCloud(true);
    try {
      const batch = createAdminBatch(adminProof);
      batch.set(doc(db, 'cast_members', updated.id), {
        memberId: updated.id,
        role: clampString(lockedRole, 60) || 'Pekak',
        bio: clampString(updated.bio, 280) || 'PK & OSIS 2025.',
        imageUrl: safeImageUrl,
        imagePosX: posX,
        imagePosY: posY,
        imageZoom: zoom,
        handle: clampString(updated.handle, 40) || `@${updated.id}`,
        instagramUrl: safeInstagramUrl,
        linkedinUrl: safeLinkedinUrl,
        updatedAt: serverTimestamp(),
        updatedBy: 'admin-studio',
      });
      await batch.commit();
      showToast(`Profil ${updated.name} berhasil disimpan!`);
      return true;
    } catch (error) {
      showToast(`Gagal menyimpan profil ${updated.name}`);
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleResetMember = async (memberId: string): Promise<void> => {
    if (!adminProof) return;
    const original = CAST_MEMBERS.find((m) => m.id === memberId);
    if (!original) return;

    const path = `cast_members/${memberId}`;
    setIsSavingCloud(true);
    try {
      const batch = createAdminBatch(adminProof);
      batch.delete(doc(db, 'cast_members', memberId));
      await batch.commit();
      showToast(`Profil ${original.name} dikembalikan ke default`);
    } catch (error) {
      showToast(`Gagal mereset profil ${original.name}`);
      handleFirestoreError(error, OperationType.DELETE, path);
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleDeleteCustomPolaroid = async (id: string): Promise<void> => {
    if (!adminProof) return;
    const path = `custom_polaroids/${id}`;
    const isBuiltIn = POLAROID_MEMORIES.some((p) => p.id === id);
    const existingInCloud = customPolaroids.find((p) => p.id === id);
    const builtIn = POLAROID_MEMORIES.find((p) => p.id === id);
    setIsSavingCloud(true);
    try {
      const batch = createAdminBatch(adminProof);
      if (isBuiltIn) {
        if (existingInCloud) {
          batch.update(doc(db, 'custom_polaroids', id), { deleted: true });
        } else if (builtIn) {
          batch.set(doc(db, 'custom_polaroids', id), {
            title: clampString(builtIn.title, 80) || 'Momen',
            date: clampString(builtIn.date.toUpperCase(), 32) || 'NOV 2026',
            caption: clampString(builtIn.caption, 160) || 'Momen',
            location: clampString(builtIn.location, 80) || 'Manado, ID',
            imageUrl: builtIn.imageUrl,
            story: clampString(builtIn.story, 600) || 'Momen',
            taggedIds: builtIn.taggedIds.slice(0, 16),
            deleted: true,
            createdAt: serverTimestamp(),
            createdBy: 'admin-studio',
          });
        }
      } else {
        batch.delete(doc(db, 'custom_polaroids', id));
      }
      await batch.commit();
      showToast('Polaroid dihapus');
    } catch (error) {
      showToast('Gagal menghapus Polaroid');
      handleFirestoreError(error, OperationType.DELETE, path);
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleDeleteCustomEpisode = async (id: string): Promise<void> => {
    if (!adminProof) return;
    const path = `custom_episodes/${id}`;
    const isBuiltIn = EPISODES.some((e) => e.id === id);
    const existingInCloud = customEpisodes.find((e) => e.id === id);
    const builtIn = EPISODES.find((e) => e.id === id);
    setIsSavingCloud(true);
    try {
      const batch = createAdminBatch(adminProof);
      if (isBuiltIn) {
        if (existingInCloud) {
          batch.update(doc(db, 'custom_episodes', id), { deleted: true });
        } else if (builtIn) {
          batch.set(doc(db, 'custom_episodes', id), {
            code: clampString(builtIn.code, 32) || 'S06 • EP 01',
            year: clampString(builtIn.year, 16) || '2026',
            dateLocation: clampString(builtIn.dateLocation, 100) || 'NOV 2026 • MANADO, ID',
            title: clampString(builtIn.title, 80) || 'Momen',
            synopsis: clampString(builtIn.synopsis, 240) || 'Momen',
            location: clampString(builtIn.location, 80) || 'Manado, ID',
            duration: clampString(builtIn.duration, 16) || '18m',
            imageUrl: builtIn.imageUrl,
            directorNote: clampString(builtIn.directorNote, 600) || 'Momen',
            castNames: builtIn.castNames.slice(0, 16),
            deleted: true,
            createdAt: serverTimestamp(),
            createdBy: 'admin-studio',
          });
        }
      } else {
        batch.delete(doc(db, 'custom_episodes', id));
      }
      await batch.commit();
      showToast('Foto galeri dihapus');
    } catch (error) {
      showToast('Gagal menghapus foto galeri');
      handleFirestoreError(error, OperationType.DELETE, path);
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleUpdateCustomPolaroid = async (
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
  ): Promise<boolean> => {
    if (!adminProof) return false;

    const cleanImageUrl = sanitizeImageSrc(clampString(payload.imageUrl, 550000));
    if (!cleanImageUrl) {
      showToast('URL foto tidak valid atau tidak aman.');
      return false;
    }

    const cleanTitle = clampString(payload.title, 80) || 'Momen Baru';
    const cleanDate = clampString(payload.date.toUpperCase(), 32) || 'NOV 2026';
    const cleanLocation = clampString(payload.location, 80) || 'Manado, ID';
    const cleanCaption = clampString(payload.caption, 160) || cleanTitle;
    const cleanStory = clampString(payload.story, 600) || cleanCaption;
    const cleanTaggedIds = payload.taggedIds.slice(0, 16);

    const path = `custom_polaroids/${id}`;
    const isInCloud = customPolaroids.some((p) => p.id === id);
    setIsSavingCloud(true);
    try {
      const batch = createAdminBatch(adminProof);
      const docData = {
        title: cleanTitle,
        date: cleanDate,
        caption: cleanCaption,
        location: cleanLocation,
        imageUrl: cleanImageUrl,
        story: cleanStory,
        taggedIds: cleanTaggedIds,
      };
      if (isInCloud) {
        batch.update(doc(db, 'custom_polaroids', id), docData);
      } else {
        batch.set(doc(db, 'custom_polaroids', id), {
          ...docData,
          createdAt: serverTimestamp(),
          createdBy: 'admin-studio',
        });
      }
      await batch.commit();
      showToast(`Polaroid "${cleanTitle}" berhasil diperbarui!`);
      return true;
    } catch (error) {
      showToast('Gagal memperbarui Polaroid');
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setIsSavingCloud(false);
    }
  };

  const handleUpdateCustomEpisode = async (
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
  ): Promise<boolean> => {
    if (!adminProof) return false;

    const cleanImageUrl = sanitizeImageSrc(clampString(payload.imageUrl, 550000));
    if (!cleanImageUrl) {
      showToast('URL foto tidak valid atau tidak aman.');
      return false;
    }

    const existingEp = customEpisodes.find((e) => e.id === id) ?? EPISODES.find((e) => e.id === id);
    const isInCloud = customEpisodes.some((e) => e.id === id);
    const cleanTitle = clampString(payload.title, 80) || 'Momen Baru';
    const cleanDate = clampString(payload.date.toUpperCase(), 32) || 'NOV 2026';
    const cleanLocation = clampString(payload.location, 80) || 'Manado, ID';
    const cleanCaption = clampString(payload.caption, 240) || cleanTitle;
    const cleanStory = clampString(payload.story, 600) || cleanCaption;
    const cleanTaggedIds = payload.taggedIds.slice(0, 16);
    const yearMatch = cleanDate.match(/\d{4}/);
    const rawYear = yearMatch ? yearMatch[0] : existingEp?.year || '2026';
    const cleanYear = clampString(rawYear.length >= 4 ? rawYear : '2026', 16);

    const taggedNames = members
      .filter((m) => cleanTaggedIds.includes(m.id))
      .map((m) => m.name)
      .slice(0, 16);

    const path = `custom_episodes/${id}`;
    setIsSavingCloud(true);
    try {
      const batch = createAdminBatch(adminProof);
      const docData = {
        code: clampString(existingEp?.code || 'S06 • EP 01', 32),
        year: cleanYear,
        dateLocation: clampString(`${cleanDate} • ${cleanLocation.toUpperCase()}`, 100),
        title: cleanTitle,
        synopsis: cleanCaption,
        location: cleanLocation,
        duration: clampString(existingEp?.duration || '18m', 16),
        imageUrl: cleanImageUrl,
        directorNote: cleanStory,
        castNames: taggedNames.length > 0 ? taggedNames : ['Peksis 25 Squad'],
      };
      if (isInCloud) {
        batch.update(doc(db, 'custom_episodes', id), docData);
      } else {
        batch.set(doc(db, 'custom_episodes', id), {
          ...docData,
          createdAt: serverTimestamp(),
          createdBy: 'admin-studio',
        });
      }
      await batch.commit();
      showToast(`Memori Timeline "${cleanTitle}" berhasil diperbarui!`);
      return true;
    } catch (error) {
      showToast('Gagal memperbarui memori Timeline');
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setIsSavingCloud(false);
    }
  };

  const totalMyListCount = (seriesInMyList ? 1 : 0) + savedItemIds.length;

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      <Navbar
        activeNav={activeNav}
        onNavigate={handleNavigate}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenMyList={() => setMyListOpen(true)}
        onOpenAdmin={() => setAdminModalOpen(true)}
        isMuted={isMuted}
        onToggleSound={handleToggleSound}
        myListCount={totalMyListCount}
      />

      <main className="w-full bg-background relative overflow-x-clip flex-1">
        <div className="flex flex-col w-full">
          {/* Cinematic Ambient FX Glow */}
          <div className="relative w-full overflow-x-clip">
            <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[850px] h-[550px] bg-primary-container/12 rounded-full blur-[150px] pointer-events-none z-0" />

            <HeroSection
              onPlayStory={() => {
                setSelectedEpisode(allEpisodes[0]);
                showToast('Memutar Peksis 25 Episode 1: "Pas Masih Menetas"');
              }}
              onMoreInfo={() => handleNavigate('the-squad')}
              isInMyList={seriesInMyList}
              onToggleMyList={handleToggleSeriesMyList}
              isMuted={isMuted}
              onToggleSound={handleToggleSound}
            />

            <PolaroidMarquee memories={allPolaroids} onSelectMemory={setSelectedMemory} />

            <CastSection members={members} onSelectMember={setSelectedMember} />

            <TimelineGallery episodes={allEpisodes} onWatchEpisode={setSelectedEpisode} />

            <FloatingMessagesSection
              messages={guestMessages}
              canPostToday={canPostToday}
              todayMessage={todayMessage}
              isLoading={messagesLoading}
              isSubmitting={messageSubmitting}
              onSubmitMessage={handleSubmitGuestMessage}
            />

            <ManifestoBanner />
          </div>
        </div>
      </main>

      <Footer />

      {/* Animated Modals */}
      <AnimatePresence>
        {adminModalOpen && (
          <AdminStudioModal
            isUnlocked={isAdminUnlocked}
            isSavingCloud={isSavingCloud}
            onUnlockSuccess={(proof) => {
              setAdminProof(proof);
              showToast('Selamat datang di Kanal Admin Peksis 25!');
            }}
            onLock={() => {
              setAdminProof(null);
              setAdminModalOpen(false);
              showToast('Kanal Admin dikunci kembali');
            }}
            onClose={() => setAdminModalOpen(false)}
            members={members}
            onUpdateMember={handleUpdateMember}
            onResetMember={handleResetMember}
            customPolaroids={allPolaroids}
            customEpisodes={allEpisodes}
            onAddMemory={handleAddMemory}
            onUpdateCustomPolaroid={handleUpdateCustomPolaroid}
            onUpdateCustomEpisode={handleUpdateCustomEpisode}
            onDeleteCustomPolaroid={handleDeleteCustomPolaroid}
            onDeleteCustomEpisode={handleDeleteCustomEpisode}
          />
        )}

        {activeSelectedEpisode && (
          <TapePlayerModal
            episode={activeSelectedEpisode}
            episodes={allEpisodes}
            onChangeEpisode={setSelectedEpisode}
            isSaved={savedItemIds.includes(activeSelectedEpisode.id)}
            onToggleSave={handleToggleItemSaved}
            onClose={() => setSelectedEpisode(null)}
          />
        )}

        {activeSelectedMember && (
          <CastDossierModal
            member={activeSelectedMember}
            onSelectEpisodeCode={(code) => {
              const ep = allEpisodes.find((e) => e.code === code) || allEpisodes[0];
              setSelectedMember(null);
              setSelectedEpisode(ep);
            }}
            onClose={() => setSelectedMember(null)}
          />
        )}

        {activeSelectedMemory && (
          <PolaroidLightboxModal
            memory={activeSelectedMemory}
            members={members}
            isSaved={savedItemIds.includes(activeSelectedMemory.id)}
            onToggleSave={handleToggleItemSaved}
            onClose={() => setSelectedMemory(null)}
          />
        )}

        {searchOpen && (
          <SearchModal
            members={members}
            episodes={allEpisodes}
            polaroids={allPolaroids}
            messages={guestMessages}
            onClose={() => setSearchOpen(false)}
            onSelectMember={setSelectedMember}
            onSelectEpisode={setSelectedEpisode}
            onSelectMemory={setSelectedMemory}
            onJumpToMessages={() => handleNavigate('top-moments')}
          />
        )}

        {myListOpen && (
          <MyListModal
            savedIds={savedItemIds}
            episodes={allEpisodes}
            polaroids={allPolaroids}
            seriesSaved={seriesInMyList}
            onToggleSeries={handleToggleSeriesMyList}
            onRemoveItem={handleToggleItemSaved}
            onWatchEpisode={setSelectedEpisode}
            onViewMemory={setSelectedMemory}
            onClose={() => setMyListOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Interactive Toast Notification */}
      <div
        className={`fixed bottom-6 right-6 z-50 bg-surface-container-high/95 backdrop-blur-md text-on-surface px-4 py-3 rounded-lg shadow-2xl flex items-center gap-space-xs transition-all duration-300 pointer-events-none ${
          toastMessage ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0'
        }`}
        role="status"
        aria-live="polite"
      >
        <span className="material-symbols-outlined text-primary-container text-[20px]">
          check_circle
        </span>
        <span className="font-body-md text-[14px]">{toastMessage || ''}</span>
      </div>
    </div>
  );
}
