export interface ArtWork {
  id: string;
  title: string;
  artist: string;
  year: string;
  museum: string;
  city: string;
  description: string;
  more: string[];
  source: string;
  credit: string;
}

export interface HabitItem {
  id: string;
  label: string;
  art: string;
  icon: string;
}

export interface GoalItem {
  id: string;
  label: string;
  done: boolean;
}

export interface DayRecord {
  done: string[];
  note: string;
}

export type ThemeSetting = 'auto' | 'dawn' | 'day' | 'sunset' | 'night';
export type LightingMood = 'dawn' | 'day' | 'sunset' | 'night';
export type TabId = 'today' | 'year' | 'goals' | 'journal';

export interface MuseumState {
  habits: HabitItem[];
  goals: GoalItem[];
  days: Record<string, DayRecord>;
  theme: ThemeSetting;
}

export const STORE_KEY = 'sarah-museum-2027-v1';

export const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر',
] as const;

export const WEEKDAYS = [
  'أحد',
  'اثنين',
  'ثلاثاء',
  'أربعاء',
  'خميس',
  'جمعة',
  'سبت',
] as const;

export const MOOD_LABELS: Record<LightingMood, string> = {
  dawn: 'فجر وردي',
  day: 'ضوء النهار',
  sunset: 'ساعة الغروب',
  night: 'ليلة باريسية',
};

export const ART: ArtWork[] = [
  {
    id: 'mona',
    title: 'الموناليزا',
    artist: 'ليوناردو دا فينشي',
    year: 'نحو 1503–1519',
    museum: 'متحف اللوفر',
    city: 'باريس، فرنسا',
    description:
      'ابتسامة غامضة ونظرة هادئة تبدوان وكأنهما تتبدلان عند تأمل اللوحة. استخدم ليوناردو تقنية السفوماتو، أي الانتقال الناعم بين الضوء والظل، ليمنح الوجه عمقًا رقيقًا. اللوحة تذكّرنا بأن التفاصيل الصغيرة قد تصنع أثرًا كبيرًا.',
    more: [
      'الحرية تقود الشعب — أوجين ديلاكروا',
      'تتويج نابليون — جاك لوي دافيد',
    ],
    source: 'https://collections.louvre.fr/en/ark:/53355/cl010062370',
    credit: 'نسخة رقمية من العمل عبر Open Culture',
  },
  {
    id: 'pearl',
    title: 'الفتاة ذات القرط اللؤلؤي',
    artist: 'يوهانس فيرمير',
    year: 'نحو 1665',
    museum: 'ماورتشهاوس',
    city: 'لاهاي، هولندا',
    description:
      'ترتسم ملامح الفتاة على خلفية داكنة، بينما يلتقط القرط اللامع نقطة الضوء. ليست صورة شخصية محددة بالضرورة، بل دراسة لشخصية وتعبير يُطلق عليها تروني. تتجلى براعة فيرمير في خلق هذا الحضور من لمسات ضوء بسيطة.',
    more: [
      'منظر لدلفت — يوهانس فيرمير',
      'درس التشريح للدكتور تولب — رامبرانت',
    ],
    source:
      'https://www.mauritshuis.nl/en/our-collection/artworks/670-girl-with-a-pearl-earring/',
    credit: 'نسخة رقمية عبر ArtCurious',
  },
  {
    id: 'sunflowers',
    title: 'دوّار الشمس',
    artist: 'فنسنت فان غوخ',
    year: '1888',
    museum: 'المعرض الوطني',
    city: 'لندن، المملكة المتحدة',
    description:
      'رسم فان غوخ أزهار دوار الشمس في آرل، مستكشفًا مدى اتساع درجات اللون الأصفر. تظهر الأزهار في مراحل مختلفة، من التفتّح إلى الذبول. أراد بهذه المجموعة أن يزيّن البيت الأصفر استقبالًا لصديقه بول غوغان.',
    more: [
      'صورة الزوجين أرنولفيني — يان فان آيك',
      'عربة القش — جون كونستابل',
    ],
    source:
      'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Sunflowers_(1888,_National_Gallery_London).jpg',
    credit: 'Wikimedia Commons، ملكية عامة',
  },
  {
    id: 'poppies',
    title: 'حقل الخشخاش',
    artist: 'كلود مونيه',
    year: '1873',
    museum: 'متحف أورسيه',
    city: 'باريس، فرنسا',
    description:
      'رسم مونيه مشهدًا ريفيًا قرب أرجنتوي، تتناثر فيه الزهور الحمراء تحت سماء مضيئة. لم يسع إلى تسجيل كل زهرة بالتفصيل؛ اهتم بالانطباع اللحظي للضوء واللون. عُرضت اللوحة في المعرض الانطباعي الأول سنة 1874.',
    more: [
      'ليلة مرصعة بالنجوم فوق الرون — فان غوخ',
      'حفلة راقصة في مولان دو لا غاليت — رينوار',
    ],
    source: 'https://smarthistory.org/a-beginners-guide-to-impressionism/',
    credit: 'نسخة رقمية عبر Smarthistory',
  },
  {
    id: 'annunciation',
    title: 'البشارة',
    artist: 'ليوناردو دا فينشي',
    year: 'نحو 1472–1476',
    museum: 'معرض أوفيزي',
    city: 'فلورنسا، إيطاليا',
    description:
      'في هذا العمل المبكر لليوناردو، تمتد حديقة زاخرة بالتفاصيل نحو جبال بعيدة، ويشكّل المنظور العمق بين الشخصيات والطبيعة. تجمع اللوحة بين دقة الرسم النباتي، الضوء اللطيف، والاهتمام المميز بعالم الطبيعة في عصر النهضة.',
    more: [
      'الربيع — ساندرو بوتيتشيلي',
      'عبادة المجوس — ليوناردو دا فينشي',
    ],
    source:
      'https://commons.wikimedia.org/wiki/File:Annunciation_(Leonardo_c._1472–1476).jpg',
    credit: 'Wikimedia Commons، عمل في الملكية العامة',
  },
  {
    id: 'wave',
    title: 'الموجة العظيمة قبالة كاناغاوا',
    artist: 'كاتسوشيكا هوكوساي',
    year: 'نحو 1830–1832',
    museum: 'متحف المتروبوليتان للفنون',
    city: 'نيويورك، الولايات المتحدة',
    description:
      'تتصاعد موجة زرقاء هائلة بينما يظهر جبل فوجي صغيرًا في الأفق. هذه مطبوعة خشبية يابانية من سلسلة «ستة وثلاثين منظرًا لجبل فوجي»، وقد أثّر تركيبها الجريء في فناني أوروبا. توجد نسخ أصلية منها في عدة متاحف، بينها المتروبوليتان.',
    more: [
      'جسر فوق بركة زنابق الماء — كلود مونيه',
      'صورة السيدة إكس — جون سنغر سارجنت',
    ],
    source: 'https://www.metmuseum.org/art/collection/search/45434',
    credit: 'نسخة رقمية عبر WOWOW',
  },
  {
    id: 'milkmaid',
    title: 'بائعة الحليب',
    artist: 'يوهانس فيرمير',
    year: 'نحو 1658–1660',
    museum: 'متحف ريكز',
    city: 'أمستردام، هولندا',
    description:
      'يتحوّل عمل منزلي بسيط، وهو صب الحليب، إلى لحظة فنية كاملة. الضوء القادم من النافذة يلمس الخبز والألوان الزرقاء والصفراء بواقعية مدهشة. فيرمير يجعل جمال الحياة اليومية جديرًا بالتأمل.',
    more: ['الحراسة الليلية — رامبرانت', 'البجعة المهددة — يان أسلين'],
    source: 'https://www.rijksmuseum.nl/en/collection/SK-A-2344',
    credit: 'نسخة رقمية عبر The History Blog',
  },
  {
    id: 'starry',
    title: 'ليلة النجوم',
    artist: 'فنسنت فان غوخ',
    year: '1889',
    museum: 'متحف الفن الحديث (MoMA)',
    city: 'نيويورك، الولايات المتحدة',
    description:
      'فوق قرية هادئة تتدوّر السماء في دوامات من الأزرق والذهبي. جمع فان غوخ بين مشاهدته للطبيعة وخياله، فحوّل الليل إلى إيقاع من الألوان والحركة. ليست سماء فوتوغرافية؛ إنها عالم بصري تعبيري.',
    more: ['زنابق الماء — كلود مونيه', 'الغجري النائم — هنري روسو'],
    source: 'https://www.moma.org/collection/works/79802',
    credit: 'نسخة رقمية عبر مقال كريستوفر بي. جونز',
  },
  {
    id: 'meninas',
    title: 'وصيفات الشرف',
    artist: 'دييغو فيلاثكيث',
    year: '1656',
    museum: 'متحف برادو',
    city: 'مدريد، إسبانيا',
    description:
      'تظهر الأميرة الصغيرة في غرفة القصر مع وصيفاتها، بينما يرسم الفنان نفسه عند الحامل. المرآة في الخلفية والأنظار المتقاطعة تجعل المشاهد جزءًا من لعبة المنظور. تتساءلين: من الذي يرسم من، وأين نقف نحن؟',
    more: [
      'الثالث من مايو 1808 — فرانسيسكو غويا',
      'حديقة المباهج الأرضية — هيرونيموس بوش',
    ],
    source: 'https://www.museodelprado.es/en',
    credit: 'نسخة رقمية عبر Architectural Digest',
  },
  {
    id: 'kiss',
    title: 'القبلة',
    artist: 'غوستاف كليمت',
    year: '1907–1908',
    museum: 'قصر بلفيدير',
    city: 'فيينا، النمسا',
    description:
      'تعكس الزخارف الذهبية والأشكال الهندسية وتفاصيل الأزهار أسلوب كليمت في مرحلته الذهبية. يملأ الذهب الخلفية، فتبدو الأشكال أقرب إلى فسيفساء لامعة منها إلى منظر واقعي. تُعد من أشهر أعمال حركة الفن الجديد في فيينا.',
    more: [
      'جوديــث الأولى — غوستاف كليمت',
      'عائلة الفنان — إيغون شيليه',
    ],
    source: 'https://www.belvedere.at/en/kiss-gustav-klimt',
    credit: 'نسخة رقمية عبر Artchive',
  },
  {
    id: 'paris',
    title: 'شارع باريس في يوم ممطر',
    artist: 'غوستاف كايبوت',
    year: '1877',
    museum: 'معهد الفن في شيكاغو',
    city: 'شيكاغو، الولايات المتحدة',
    description:
      'أرصفة مبللة ومظلات داكنة وشوارع واسعة تُجسّد باريس بعد تحوّلها العمراني. اختار كايبوت زاوية منظور غير مألوفة، تمنح المشاهد شعورًا بأنه يسير في الشارع. يتلاعب بالمسافات والتقاط لحظة من الحياة الحديثة.',
    more: [
      'بعد ظهر الأحد على جزيرة غراند جات — جورج سورا',
      'غرفة النوم — فنسنت فان غوخ',
    ],
    source: 'https://www.artic.edu/artworks/20684/paris-street-rainy-day',
    credit: 'نسخة رقمية عبر The Washington Post',
  },
  {
    id: 'irises',
    title: 'زهور السوسن',
    artist: 'فنسنت فان غوخ',
    year: '1889',
    museum: 'متحف جيه بول غيتي',
    city: 'لوس أنجلوس، الولايات المتحدة',
    description:
      'ترتفع سيقان السوسن وتتداخل أوراقها بخطوط من الأزرق والأخضر. رسم فان غوخ اللوحة في جنوب فرنسا مستلهمًا الأزهار في الحديقة. تتيح لنا حركتها المرحة وألوانها الغنية فرصة لملاحظة ما قد نمر به دون انتباه.',
    more: [
      'اختطاف أوروبا — رامبرانت',
      'بوابة كاتدرائية روان في ضوء الصباح — كلود مونيه',
    ],
    source:
      'https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Irises_(1889).jpg',
    credit: 'Wikimedia Commons، ملكية عامة',
  },
];

export const DEFAULT_HABITS: HabitItem[] = [
  { id: 'read', label: 'قراءة', art: 'pearl', icon: 'book' },
  { id: 'water', label: 'شرب الماء', art: 'milkmaid', icon: 'drop' },
  { id: 'learn', label: 'تعلّم شيء جديد', art: 'wave', icon: 'spark' },
  { id: 'write', label: 'كتابة يومياتي', art: 'starry', icon: 'pen' },
  { id: 'create', label: 'وقت للإبداع', art: 'sunflowers', icon: 'palette' },
];

export const ART_IMAGES: Record<string, string> = {
  annunciation: '/assets/annunciation.png',
  irises: '/assets/irises.jpg',
  kiss: '/assets/kiss.jpg',
  meninas: '/assets/meninas.jpg',
  milkmaid: '/assets/milkmaid.jpg',
  mona: '/assets/mona.jpg',
  paris: '/assets/paris.jpg',
  pearl: '/assets/pearl.jpg',
  poppies: '/assets/poppies.jpg',
  starry: '/assets/starry.jpg',
  sunflowers: '/assets/sunflowers.jpg',
  wave: '/assets/wave.jpg',
};

export function byArt(id: string): ArtWork {
  return ART.find((a) => a.id === id) || ART[0];
}

export function imgPath(a: ArtWork | string): string {
  const id = typeof a === 'string' ? a : a.id;
  return ART_IMAGES[id] || ART_IMAGES.mona;
}

/**
 * Map legacy unicode icons from pre-existing localStorage records cleanly to SVG icon keys.
 */
export function resolveHabitIconKey(icon: string | undefined, id?: string): string {
  if (!icon) {
    if (id === 'read') return 'book';
    if (id === 'water') return 'drop';
    if (id === 'learn') return 'spark';
    if (id === 'write') return 'pen';
    if (id === 'create') return 'palette';
    return 'spark';
  }
  if (['book', 'drop', 'spark', 'pen', 'palette'].includes(icon)) return icon;
  if (icon === '▤') return 'book';
  if (icon === '◌') return 'drop';
  if (icon === '✧' || icon === '✦') return 'spark';
  if (icon === '✎') return 'pen';
  if (icon === '✿') return 'palette';
  return 'spark';
}
