export type CastCategory = 'pekak' | 'filsuf' | 'word' | 'doi';

export interface CastMember {
  id: string;
  name: string;
  initials: string;
  role: string;
  handle: string;
  instagramUrl: string;
  linkedinUrl: string;
  categories: CastCategory[];
  imageUrl: string;
  bio: string;
  featuredEpisodes: string[];
}

export interface PolaroidMemory {
  id: string;
  title: string;
  date: string;
  caption: string;
  location: string;
  imageUrl: string;
  story: string;
  taggedIds: string[];
}

export interface Episode {
  id: string;
  code: string;
  year: string;
  dateLocation: string;
  title: string;
  synopsis: string;
  location: string;
  duration: string;
  imageUrl: string;
  directorNote: string;
  castNames: string[];
}

export interface GuestbookMessage {
  id: string;
  author: string;
  text: string;
  createdAt: string;
  dateKey: string;
}

export const HERO_STUDIO_IMAGE_URL = '/assets/aistudio/PHOTO-2026-11-29-00-52-08_0b009378.jpg';
export const HERO_BW_IMAGE_URL = '/assets/aistudio/hero_bw_landscape.jpg';
export const HERO_IMAGE_URL = HERO_STUDIO_IMAGE_URL;

export const POLAROID_MEMORIES: PolaroidMemory[] = [
  {
    id: 'pol-menetas',
    title: 'Pas Masih Menetas',
    date: '2025',
    caption: 'Putih abu-abu & selempang PK & OSIS 2025',
    location: 'Studio Foto, Manado',
    imageUrl: '/assets/aistudio/PHOTO-2026-11-29-00-52-08_0b009378.jpg',
    story:
      'Awal mula PK & OSIS 2025 SMA Negeri 1 Manado. Masih polos pakai seragam putih abu-abu dan selempang biru dongker.',
    taggedIds: ['cindy', 'lim', 'fila', 'beauty'],
  },
  {
    id: 'pol-graduation',
    title: 'Graduation Day',
    date: 'MEI 2026',
    caption: 'Kebaya, batik, dan senyum di panggung penamatan XII',
    location: 'SMA Negeri 1 Manado',
    imageUrl: '/assets/aistudio/image_7e7130fb.png',
    story:
      'Jumat, 15 Mei 2026 — Penamatan Siswa Kelas XII SMA Negeri 1 Manado. Semua tampil rapi pakai kebaya dan batik di panggung kelulusan.',
    taggedIds: ['cindy', 'adel', 'rena', 'keyra'],
  },
  {
    id: 'pol-senja',
    title: 'Senja di Tepi Laut',
    date: 'BLUE HOUR',
    caption: 'Kursi lipat, es kopi, dan obrolan sampai langit gelap',
    location: 'Pantai Manado',
    imageUrl: '/assets/aistudio/image_8b02ae80.png',
    story:
      'Sore santai di pinggir laut. Duduk melingkar di kursi lipat sambil lihat matahari turun.',
    taggedIds: ['nia', 'daniel', 'shine', 'adrian'],
  },
  {
    id: 'pol-digibox-line',
    title: 'Studio Digibox Lineup',
    date: 'STUDIO',
    caption: 'Formasi baris santai ala @Studio Digibox',
    location: 'Studio Digibox, Manado',
    imageUrl: '/assets/aistudio/image_47699021.png',
    story:
      'Sesi foto santai tanpa seragam di Studio Digibox.',
    taggedIds: ['nai', 'adrian', 'eze', 'marvel'],
  },
  {
    id: 'pol-pk-menetas',
    title: 'PK 2025 · Masih Menetas',
    date: '2025',
    caption: 'Enam orang PK 2025 di era putih abu-abu',
    location: 'Studio Foto, Manado',
    imageUrl: '/assets/aistudio/image_a2fad429.png',
    story:
      'Ketua, Sekretaris, dan Wakil PK 2025 berpose rapi dengan selempang di awal masa bakti.',
    taggedIds: ['cindy', 'lim', 'fila', 'beauty', 'nai', 'adrian'],
  },
  {
    id: 'pol-girls',
    title: 'Studio Digibox Girls',
    date: 'STUDIO',
    caption: 'Close-up cewek-cewek Peksis 25 di studio',
    location: 'Studio Digibox, Manado',
    imageUrl: '/assets/aistudio/image_27715059.png',
    story:
      'Sesi foto di @Studio Digibox bareng cewek-cewek Peksis 25.',
    taggedIds: ['cindy', 'keyra', 'sheryl', 'mel'],
  },
];

export const CAST_MEMBERS: CastMember[] = [
  // PEKAK (6)
  {
    id: 'cindy',
    name: 'Cindy',
    initials: 'CN',
    role: 'Pekak',
    handle: '@cindy',
    instagramUrl: 'https://instagram.com/cindy',
    linkedinUrl: '',
    categories: ['pekak'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBcao5pJ4ubSqSZaXwVLlTZfm0yKEbZgujpPd86nckJVB40yBXFhnz6Y4VNrfsJH-_fIkMaYFTCtcBlRF1tN2UqSA-ejkqDUFS4qAtk18ZFkNfyLkd6JDuKet8oVzRRcz08di6JwZqq_9tQ8MV5jIbb1q2OqgoaBjuYhvG1kBdygxzkG7CR6rSCXmmwuIiXFtekOu1yVQwvnR18AMujjuTUIXpMz3u8utIkhNdMhK-1',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S01 • EP 01', 'S05 • EP 08'],
  },
  {
    id: 'lim',
    name: 'Lim',
    initials: 'LM',
    role: 'Pekak',
    handle: '@lim',
    instagramUrl: 'https://instagram.com/lim',
    linkedinUrl: '',
    categories: ['pekak'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBe4FEk-rFJRuuadK0lcqqC9rglRBbMNsGyRWV8Ob-qyrR804wuuKwxIAmS9chDS0X3neKcuVXGatVmHwfpGastcKWd3D5Bc9Txcb_8wLaRbrgiXP0I8jb0xhaBxseFAwWcAMa_E7_4F0fSy_qP7rmetakyJ210FDtwGCC0iEyPjdBuxfk-Xu9HR2lwHhHdE6FwbYRJ9YyT1IYPrAes8Za02Y3PxirTGJDJkFBoOWJ8',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S01 • EP 01', 'S02 • EP 03'],
  },
  {
    id: 'fila',
    name: 'Fila',
    initials: 'FL',
    role: 'Pekak',
    handle: '@fila',
    instagramUrl: 'https://instagram.com/fila',
    linkedinUrl: '',
    categories: ['pekak'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuACe9_TSpvjpFsITCRge35Bw3HKH9tUWqFQ3Epce3imCcO9zfzlK2GwF3VdsRmhiYuF0tM-Lw3KCZYCMCBHzio4vhtrOPmZ6LXDgACJDg1X6i2uDMCgkaupLFA5B-EiRpijvsD5BNmPM2a_hakmQNceB-wkNE5wV8Hl_XIxDtAesR8AQThil6TR4ET6uwbRb7hix_N0VPJ4uU8PIZoP6QRgTebo58Cfyo8Y5h-W3g9k',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S01 • EP 01', 'S02 • EP 03'],
  },
  {
    id: 'beauty',
    name: 'Beauty',
    initials: 'BT',
    role: 'Pekak',
    handle: '@beauty',
    instagramUrl: 'https://instagram.com/beauty',
    linkedinUrl: '',
    categories: ['pekak'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDcxQ9lH7q-pguNV2gyJgGoW_ydcFLCHTXfG0KVWcRMUUD9uXwMCRt_xXyfLatviiA65IyzaabDMlBbWF26MwpVpWkInanIjjYIERnjD7_9g-PnAXZx6uBZeZKKeieOsTdpZJYOzCMLAgQ1eL17Gq-FXjoUvr_TaXnQHxCcwRcUFGxoFDKgVsJciyzvSpmypoQl_bWcVHoQsPoG3B7pW2FQWSXsFg3gVtcZF3SgFvXq',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S01 • EP 01', 'S04 • EP 06'],
  },
  {
    id: 'nai',
    name: 'Nai',
    initials: 'NA',
    role: 'Pekak',
    handle: '@nai',
    instagramUrl: 'https://instagram.com/nai',
    linkedinUrl: '',
    categories: ['pekak'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBdxfguKKfXw1MH226Wmz97LIydzGhZiWQqngfrtOr4-HLbeGO-t4Vglt8PifYAZ3FaRWyuK-opRFr60p5bpO319d0k1-Zb55CwFcr5KzZ_Fa-kGPRlYbTivj5mcukSPjiBURZgbybpulnSr_PRvYG0ohABZqwvlgiZ7BluqB3qAFNnuUQAUDIffB4KXJdAmdEmKA6q_-tbv2PowKkQFZAx5m-BKpHRbXGcNCBGbr9_',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S02 • EP 03', 'S03 • EP 04'],
  },
  {
    id: 'adrian',
    name: 'Adrian',
    initials: 'AD',
    role: 'Pekak',
    handle: '@adrian',
    instagramUrl: 'https://instagram.com/adrian',
    linkedinUrl: '',
    categories: ['pekak'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuACBnjIgqO_ollANMKPnU5IPArGtIJ1QoMtqKRHyrrtnCvnHr04Qv9s6lZ2_e2ZgKPPyvZsZ26BRPvA3Ab6deqT41vmuUwiioJ7hIS8bgo5-Oj2N9wDOy-C2x5muoU7y6d2K2drjSCgNOiL7nd2bdcfdSwFUmYNHcMe__dLfyvQCj6gxT1nGTkZjUhy9-0ocHd9cIzWusGSWEEscn3wqG6cLTlUipYruG0pDj6-3dlu',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S02 • EP 03', 'S04 • EP 07'],
  },

  // FILSUF (4)
  {
    id: 'adel',
    name: 'Adel',
    initials: 'AL',
    role: 'Filsuf',
    handle: '@adel',
    instagramUrl: 'https://instagram.com/adel',
    linkedinUrl: '',
    categories: ['filsuf'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCt_TSYx6e70xxP7fByAUm_GaRcs2TMoF5wcHRzQdOpFV5aC2JDxLBOeEwgpYhfVsKaDs_Pm9JIM2N_iLWdElreHxqB3nVD5jLdC2RWmdJVAXpIiXG5DRJtHCHMvsahMx6x68VfH7T0af4QGJdpq3pXoE_Ty85tQIkZH2S2KXw7n15TuxatG-cR_nq0XqdtV8xjhDjgk_Gb58phnfDG1apI5WU1JGktpBza6h7xtubQ',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S03 • EP 05', 'S05 • EP 08'],
  },
  {
    id: 'rena',
    name: 'Rena',
    initials: 'RN',
    role: 'Filsuf',
    handle: '@rena',
    instagramUrl: 'https://instagram.com/rena',
    linkedinUrl: '',
    categories: ['filsuf'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCvnSEdMx9ItuGTJ44FkRQ5leBTAM1Tfqo_5dQ6UIMX5mugFfcpzP9GEvlZg22cJpOzfn4Sl09l2x0aaOWph9HIhWa8UZ-AxkT0ERn2rMKhS8pLK2jRCBl4SVqT7fCqKLOHclq7Sn5hONi9veHqAEVuqJwckgHi8YKhLXFH8fL4e1JlYN_tOwuliWeY2uzgGkc_ckgKvit_zDNK7LCN3YIp8ZDLQB2Wg6aLhBuILphR',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S04 • EP 06', 'S05 • EP 08'],
  },
  {
    id: 'marvel',
    name: 'Marvel',
    initials: 'MV',
    role: 'Filsuf',
    handle: '@marvel',
    instagramUrl: 'https://instagram.com/marvel',
    linkedinUrl: '',
    categories: ['filsuf'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOF6-jwGt6dSeg3Pw7CONMOra6ozo9Vlwe0bvHVp9aSE8OV0Fh0FuZlI8aOCriRB3Y8j9hGokUG4pSPKgXdIucMNmlipJXY-R4zGUx6fTv5kU6kx2d7jxbJhuSUYn1oMZtf74m53JrmfZG5n64q5v7lt1kcBzrEeoUvG6Ucyl8S3F3_4k0rL95MPV6JFlM8KD5bYhkzGVzJg67We_XKtwieGc1JkA_DhlNR6AbGDy9',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S01 • EP 02', 'S04 • EP 07'],
  },
  {
    id: 'eze',
    name: 'Eze',
    initials: 'EZ',
    role: 'Filsuf',
    handle: '@eze',
    instagramUrl: 'https://instagram.com/eze',
    linkedinUrl: '',
    categories: ['filsuf'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuA0qAfxK7mnNSHD-Nahv7E_n8uo1Ww8hxGZ76XM1E5_6xbIhAAjKp4CVuYu6pK4lb9NQse3n_BU8Smw_gpOOs2RCYJHkz0i4evAMhwcwq16mWkd9_uR-aF4VZUv_v_G6B04FWfjk_-xElDCFXZHl5CDDrt4Ve_5W1muQuMx1ipxwlDt8xU2uNF5AaisY0RbNesGg8NbehB2_bhuZVD6VRBTCeWaAuK2wJGYnb15sN-W',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S01 • EP 02', 'S03 • EP 04'],
  },

  // WORD (3)
  {
    id: 'keyra',
    name: 'Keyra',
    initials: 'KY',
    role: 'Word',
    handle: '@keyra',
    instagramUrl: 'https://instagram.com/keyra',
    linkedinUrl: '',
    categories: ['word'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBOzLBYYQm8bnd87KtS6B0BoB0pXKben9OwPfWQb3gyWH4K6ctUUAbKkU79NARlbY8riUPJCT83Ycui66NtRBYPxOQnVRExPMpNVjrc2x1raLzKg-vcasbjscOOTUKfusjPC6EdxQ8gSfy0hNrdIKh6YmbUiNmrk_4qEwJ55hwDLYZoZBnj4ojBkQx_SiDO6RUnzRZb-PSybPm0Pl-4_nX7xzZ3R-SI8SQRGxXg5UHG',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S04 • EP 06', 'S05 • EP 08'],
  },
  {
    id: 'sheryl',
    name: 'Sheryl',
    initials: 'SH',
    role: 'Word',
    handle: '@sheryl',
    instagramUrl: 'https://instagram.com/sheryl',
    linkedinUrl: '',
    categories: ['word'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCgQVdvABTu-pM0FCZKE6H0vv-YidOuzwGxe2B7YCQut2MdCnS2ZD_K3rawfsxDY594-mQC--cH_wA9JLYv1vpZ61eOTpo-EUKOr5_SrSLYZVkxbrV6NotSuC-rHitKdcBloXAu0gcD1-kYjsxQWoLEH4Wv4GE2cuBwZ4AYRc7k0pl89y05bBkf4dmLzybv6_PhD1vCshSVtapw04IeSySDU7DO-rHdUiu99bqXmRi_',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S03 • EP 05', 'S04 • EP 06'],
  },
  {
    id: 'mel',
    name: 'Mel',
    initials: 'ML',
    role: 'Word',
    handle: '@mel',
    instagramUrl: 'https://instagram.com/mel',
    linkedinUrl: '',
    categories: ['word'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDr6_ML2wpGqLJRDrCkF3qCgGZGt9ACwmR4tla-rL5sPjMsAtSbiUTHsd3Uvk9IiPdMv5jVrhv0jPM-q1oB7y0jBESr3Rv25D7e0mWgUkAdBnghJ_sJo52CZJmhxJViFt0ChJ5OgGsMDIosfkzu8_hjWf7ct_WEczFjGKKBpbF2OO70_KdvgXasbQXmZfxIdaE91KPBYhd-_gXSWt0Jf3JfCOPmcvNnwLwpZOT6_Ku0',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S01 • EP 01', 'S03 • EP 05'],
  },

  // DOI (3)
  {
    id: 'nia',
    name: 'Nia',
    initials: 'NI',
    role: 'Doi',
    handle: '@nia',
    instagramUrl: 'https://instagram.com/nia',
    linkedinUrl: '',
    categories: ['doi'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCk-6HH4sN9UGfzmXVKZhGNo2nxU1eskKxGkMC7kr4FPKFXh_mRIpqDlaSSyYZ_WUGuRiL0orvJLduUrOv6lIjjgORUb_VXQqy4X5nl36-rfTLev7HgfKZJrEcYjDEELS9Y5qBKBYdKRzRGTbmrimS696vTvv53AE9UrXY1UybMcb7WFBBUBoib22Z-ElyJoifV-gD4RBt8hnxcHOaAi57KgaHou318zjTTA8xuMSnZ',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S04 • EP 07', 'S05 • EP 08'],
  },
  {
    id: 'daniel',
    name: 'Daniel',
    initials: 'DN',
    role: 'Doi',
    handle: '@daniel',
    instagramUrl: 'https://instagram.com/daniel',
    linkedinUrl: '',
    categories: ['doi'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAnrLbJ09EYnxUryzIlBojaa2YKCeD04sWIuNtwremHaxJ2plPRbh4vcOXGMI903bwxp4KC_yn4nfUNjLCBuyIvES4BUk0qCi4mU-trmqiz_P9Nr2eOzvM1SjyveunzYV9k2Zl6Tl3y9AjLRBR8rWFKCzlcuJrcbHbdnRL2vUouBdE-wXNgMf_HyJDR6TubAbTG3qJPwy2QDoIx3aDfyFx32h1xMekU7VWQ_8MZQ4Wf',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S04 • EP 07', 'S05 • EP 08'],
  },
  {
    id: 'shine',
    name: 'Shine',
    initials: 'SN',
    role: 'Doi',
    handle: '@shine',
    instagramUrl: 'https://instagram.com/shine',
    linkedinUrl: '',
    categories: ['doi'],
    imageUrl:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCROq9cDC7iRt83cQuvxvNiB-BegZKhwpJvCAyZeX4iW1tQcMowcH2-w7S47v0YNeownc2I8gkKvTbTlv4DM1Pdd7ej6j5Dax70DBpYkXlEkwCT7FPBnoIcRKloSnJoLqvqvGkDyE6stE6f0bMmY4pHlzeKGZDq77WIRjbwMnnp3KVNNAjnl7oZzwkOrmTjbangu9vEi3L41XLNCghPQ5TLiBmZYqzCrH9V4QpRnvp9',
    bio: 'PK & OSIS 2025 · SMA Negeri 1 Manado.',
    featuredEpisodes: ['S03 • EP 04', 'S04 • EP 07'],
  },
];

export const EPISODES: Episode[] = [
  {
    id: 'ep-1',
    code: 'S01 • EP 01',
    year: '2025',
    dateLocation: 'PUTIH ABU-ABU • PK & OSIS 2025',
    title: 'Pas Masih Menetas',
    synopsis:
      'Masih polos pakai seragam putih abu-abu lengkap dengan selempang PK & OSIS 2025.',
    location: 'Manado, ID',
    duration: '42m',
    imageUrl: '/assets/aistudio/PHOTO-2026-11-29-00-52-08_0b009378.jpg',
    directorNote:
      'Foto studio pertama dengan formasi putih abu-abu.',
    castNames: ['Cindy', 'Lim', 'Fila', 'Beauty', 'Mel'],
  },
  {
    id: 'ep-2',
    code: 'S01 • EP 02',
    year: '2025',
    dateLocation: 'PUTIH ABU-ABU • FORMASI 16',
    title: 'Pas Masih Menetas: Formasi 16',
    synopsis:
      'Enam belas pengurus PK & OSIS 2025 dalam satu bingkai putih abu-abu.',
    location: 'SMAN 1 Manado',
    duration: '36m',
    imageUrl: '/assets/aistudio/image_153aac97.png',
    directorNote:
      'Pose resmi seragam putih abu-abu sebelum kesibukan proker dimulai.',
    castNames: ['Cindy', 'Lim', 'Eze', 'Marvel', 'Adrian'],
  },
  {
    id: 'ep-3',
    code: 'S02 • EP 03',
    year: '2025',
    dateLocation: 'PUTIH ABU-ABU • PK 2025',
    title: 'Pas Masih Menetas: Squad PK',
    synopsis:
      'Barisan pengurus Perwakilan Kelas 2025 dengan selempang biru dongker.',
    location: 'Studio Foto, Manado',
    duration: '29m',
    imageUrl: '/assets/aistudio/image_a2fad429.png',
    directorNote:
      'Sesi foto khusus tim PK 2025 di studio.',
    castNames: ['Lim', 'Fila', 'Nai', 'Adrian'],
  },
  {
    id: 'ep-4',
    code: 'S03 • EP 04',
    year: '2025',
    dateLocation: 'STUDIO DIGIBOX • CASUAL',
    title: 'Studio Digibox Lineup',
    synopsis:
      'Lepas seragam, ganti outfit santai di sesi foto studio bareng.',
    location: 'Studio Digibox, ID',
    duration: '34m',
    imageUrl: '/assets/aistudio/image_47699021.png',
    directorNote:
      'Butuh beberapa kali hitungan sebelum semua siap lihat kamera.',
    castNames: ['Nai', 'Adrian', 'Eze', 'Shine'],
  },
  {
    id: 'ep-5',
    code: 'S03 • EP 05',
    year: '2025',
    dateLocation: 'STUDIO DIGIBOX • PORTRAIT',
    title: 'Casual Frame',
    synopsis:
      'Potret studio santai — duduk lesehan atau berdiri, tetap satu frame.',
    location: 'Studio Digibox, ID',
    duration: '31m',
    imageUrl: '/assets/aistudio/image_c25b74a2.png',
    directorNote:
      'Sesi foto santai sebelum ujian akhir dimulai.',
    castNames: ['Adel', 'Sheryl', 'Mel'],
  },
  {
    id: 'ep-6',
    code: 'S04 • EP 06',
    year: '2025',
    dateLocation: 'STUDIO DIGIBOX • GIRLS',
    title: 'Studio Digibox Girls',
    synopsis:
      'Enam cewek Peksis 25 di sesi foto studio santai.',
    location: 'Studio Digibox, ID',
    duration: '28m',
    imageUrl: '/assets/aistudio/image_38e796d7.png',
    directorNote:
      'Foto bareng setelah agenda rapat kelar.',
    castNames: ['Cindy', 'Beauty', 'Rena', 'Keyra', 'Sheryl'],
  },
  {
    id: 'ep-7',
    code: 'S04 • EP 07',
    year: '2026',
    dateLocation: 'BLUE HOUR • PANTAI MANADO',
    title: 'Senja di Tepi Laut',
    synopsis:
      'Kursi lipat, minuman dingin, dan sore santai menjelang kelulusan.',
    location: 'Pantai Manado, ID',
    duration: '46m',
    imageUrl: '/assets/aistudio/image_8b02ae80.png',
    directorNote:
      'Langit biru sore di tepi pantai.',
    castNames: ['Adrian', 'Marvel', 'Nia', 'Daniel', 'Shine'],
  },
  {
    id: 'ep-8',
    code: 'S05 • EP 08',
    year: '2026',
    dateLocation: '15 MEI 2026 • SMAN 1 MANADO',
    title: 'Graduation Day',
    synopsis:
      'Berkebaya dan berbatik di panggung Penamatan Siswa Kelas XII SMA Negeri 1 Manado.',
    location: 'SMAN 1 Manado, ID',
    duration: '64m',
    imageUrl: '/assets/aistudio/image_7e7130fb.png',
    directorNote:
      'Jumat, 15 Mei 2026. Penamatan Kelas XII bareng Peksis 25.',
    castNames: ['Cindy', 'Adel', 'Rena', 'Keyra', 'Nia', 'Daniel'],
  },
];
