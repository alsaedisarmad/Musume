import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowUpLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Feather,
  Home,
  LayoutGrid,
  Settings,
  Sun,
} from 'lucide-react';
import {
  ART,
  ArtWork,
  GoalItem,
  HabitItem,
  MOOD_LABELS,
  MONTHS,
  MuseumState,
  TabId,
  ThemeSetting,
} from './data/museum';
import {
  dateObj,
  getTimeSnapshot,
  labelDate,
  shiftDate,
  startDate,
  toIso,
  validDate,
} from './lib/dates';
import { loadMuseumState, persistMuseumState } from './lib/storage';
import { MuseumCanvas, MuseumCanvasHandle } from './components/MuseumCanvas';
import { HabitGallery } from './components/HabitGallery';
import { MuseumOrnament } from './components/Icons';
import {
  ConfirmDialog,
  EditGoalDialog,
  ModalState,
  MuseumModals,
} from './components/MuseumModals';
import { OpeningCurtain } from './components/OpeningCurtain';
import { YearHalls } from './components/YearHalls';
import { GoalsView } from './components/GoalsView';
import { JournalView } from './components/JournalView';
import { PixelPainting } from './components/PixelPainting';

const NAV_ITEMS: Array<{ id: TabId; label: string; mobileLabel: string }> = [
  { id: 'today', label: 'جولة اليوم', mobileLabel: 'اليوم' },
  { id: 'year', label: 'قاعات السنة', mobileLabel: 'القاعات' },
  { id: 'goals', label: 'أهدافي', mobileLabel: 'أهدافي' },
  { id: 'journal', label: 'دفتر الذكريات', mobileLabel: 'الذكريات' },
];

const THEME_CYCLE: ThemeSetting[] = ['auto', 'dawn', 'day', 'sunset', 'night'];
const INTRO_SESSION_KEY = 'sarah-museum-intro-played-v1';

function getInitialTab(): TabId {
  const hash = location.hash.slice(1) as TabId;
  return ['today', 'year', 'goals', 'journal'].includes(hash) ? hash : 'today';
}

export default function App() {
  const initialLoad = useMemo(() => loadMuseumState(), []);
  const [state, setState] = useState<MuseumState>(initialLoad.state);
  const [storageOK, setStorageOK] = useState<boolean>(initialLoad.storageOK);
  const [selected, setSelected] = useState<string>(() => startDate());
  const [tab, setTab] = useState<TabId>(() => getInitialTab());
  const [modal, setModal] = useState<ModalState>({ type: 'none' });
  const [confirmReq, setConfirmReq] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);
  const [toast, setToast] = useState<{ msg: string; show: boolean }>({ msg: '', show: false });
  const [timeSnap, setTimeSnap] = useState(() => getTimeSnapshot(initialLoad.state.theme));
  const [webglFallback, setWebglFallback] = useState(false);

  const reducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (reducedMotion) return false;
    try {
      return !sessionStorage.getItem(INTRO_SESSION_KEY);
    } catch {
      return false;
    }
  });

  const canvasRef = useRef<MuseumCanvasHandle | null>(null);
  const louvreWindowNodeRef = useRef<HTMLElement | null>(null);
  const reliefWindowNodeRef = useRef<HTMLDivElement | null>(null);
  const pageContainerRef = useRef<HTMLDivElement | null>(null);
  const toastTimerRef = useRef<number | undefined>(undefined);

  const attachLouvreWindow = useCallback((node: HTMLElement | null) => {
    louvreWindowNodeRef.current = node;
    canvasRef.current?.setLouvreWindowEl(node);
  }, []);

  const attachReliefWindow = useCallback((node: HTMLDivElement | null) => {
    reliefWindowNodeRef.current = node;
    canvasRef.current?.setReliefWindowEl(node);
  }, []);

  useEffect(() => {
    if (tab === 'today') {
      canvasRef.current?.setLouvreWindowEl(louvreWindowNodeRef.current);
      canvasRef.current?.setReliefWindowEl(reliefWindowNodeRef.current);
    } else {
      canvasRef.current?.setLouvreWindowEl(null);
      canvasRef.current?.setReliefWindowEl(null);
    }
  }, [tab]);

  const notify = useCallback((msg: string) => {
    setToast({ msg, show: true });
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 2800);
  }, []);

  const commitState = useCallback((updater: (prev: MuseumState) => MuseumState) => {
    setState((prev) => {
      const next = updater(prev);
      setStorageOK(persistMuseumState(next));
      return next;
    });
  }, []);

  // Update clock & mood every 20s and on theme change
  useEffect(() => {
    const update = () => {
      const snap = getTimeSnapshot(state.theme);
      setTimeSnap(snap);
      document.documentElement.dataset.theme = snap.mode;
    };
    update();
    const id = window.setInterval(update, 20000);
    return () => window.clearInterval(id);
  }, [state.theme]);

  // Sync URL hash and crisp GPU-only page entrance motion
  const switchTab = useCallback(
    (next: TabId, scrollTop = true) => {
      setTab(next);
      history.replaceState(null, '', `#${next}`);
      if (scrollTop) {
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
      if (!reducedMotion && pageContainerRef.current) {
        gsap.fromTo(
          pageContainerRef.current,
          { opacity: 0.55, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.28,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
          }
        );
      }
    },
    [reducedMotion]
  );

  // Selected day derivations
  const currentDay = state.days[selected] || { done: [], note: '' };
  const selectedObj = dateObj(selected);
  const monthIdx = selectedObj.getMonth();
  const featuredArt = ART[monthIdx] || ART[0];

  const handleSetDate = useCallback((d: string) => {
    if (!validDate(d)) return;
    setSelected(d);
  }, []);

  const handleToggleHabit = useCallback(
    (_habit: HabitItem, art: ArtWork, nextDone: boolean) => {
      commitState((prev) => {
        const existing = prev.days[selected] || { done: [], note: '' };
        const doneSet = new Set(existing.done);
        if (nextDone) {
          doneSet.add(_habit.id);
        } else {
          doneSet.delete(_habit.id);
        }
        return {
          ...prev,
          days: {
            ...prev.days,
            [selected]: { ...existing, done: Array.from(doneSet) },
          },
        };
      });
      if (nextDone) {
        canvasRef.current?.triggerGoldBurst();
        notify(`انكشفت لوحة ${art.title}`);
      } else {
        notify('أُعيدت اللوحة إلى الستار');
      }
    },
    [commitState, notify, selected]
  );

  const handleNoteChange = useCallback(
    (note: string) => {
      commitState((prev) => {
        const existing = prev.days[selected] || { done: [], note: '' };
        return {
          ...prev,
          days: {
            ...prev.days,
            [selected]: { ...existing, note },
          },
        };
      });
    },
    [commitState, selected]
  );

  const handleSaveNote = useCallback(() => {
    const ok = persistMuseumState(state);
    setStorageOK(ok);
    notify(ok ? 'حُفظت ذكراك' : 'لم يتم الحفظ — راجعي الإعدادات');
  }, [notify, state]);

  const handleCycleTheme = useCallback(() => {
    commitState((prev) => {
      const idx = THEME_CYCLE.indexOf(prev.theme);
      return { ...prev, theme: THEME_CYCLE[(idx + 1) % THEME_CYCLE.length] };
    });
  }, [commitState]);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleHallScroll = useCallback((progress: number) => {
    canvasRef.current?.setHallScroll(progress);
  }, []);

  const handleAddGoal = useCallback(
    (label: string) => {
      commitState((prev) => ({
        ...prev,
        goals: [
          ...prev.goals,
          {
            id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
            label,
            done: false,
          },
        ],
      }));
      notify('أُضيف هدف جديد إلى متحفك');
    },
    [commitState, notify]
  );

  const handleToggleGoal = useCallback(
    (id: string, done: boolean) => {
      commitState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, done } : g)),
      }));
      if (done) {
        canvasRef.current?.triggerGoldBurst();
        notify('أحسنتِ، اكتمل هدفك');
      }
    },
    [commitState, notify]
  );

  const handleSaveEditedGoal = useCallback(
    (id: string, label: string) => {
      commitState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, label } : g)),
      }));
    },
    [commitState]
  );

  const handleDeleteGoal = useCallback(
    (id: string) => {
      setConfirmReq({
        title: 'حذف الهدف',
        message: 'حذف هذا الهدف؟',
        confirmLabel: 'حذف',
        onConfirm: () => {
          commitState((prev) => ({
            ...prev,
            goals: prev.goals.filter((g) => g.id !== id),
          }));
        },
      });
    },
    [commitState]
  );

  return (
    <div className="relative min-h-dvh text-[#F3E9D2]">
      {/* Single 2.5D WebGL Canvas & Renderer */}
      <MuseumCanvas
        ref={canvasRef}
        mood={timeSnap.mode}
        tab={tab}
        monthIndex={monthIdx}
        reducedMotion={reducedMotion}
        onFallbackChange={setWebglFallback}
      />

      {/* Cinematic 4-second Opening Sequence (once per session, skippable) */}
      {showIntro && (
        <OpeningCurtain
          onProgressLights={(v) => canvasRef.current?.setIntroLightLevel(v)}
          onProgressDolly={(v) => canvasRef.current?.setIntroDolly(v)}
          onComplete={handleIntroComplete}
        />
      )}

      {/* Foreground Accessible HTML Layer */}
      <div className="relative z-10 flex flex-col min-h-dvh">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-20 bg-[#07110F]/88 border-b border-[#C6A45C]/25">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 sm:h-[72px] flex items-center justify-between gap-6">
            <a
              href="#today"
              onClick={(e) => {
                e.preventDefault();
                switchTab('today');
              }}
              className="font-display text-xl sm:text-2xl text-[#F3E9D2] whitespace-nowrap shrink-0 tracking-wide"
              aria-label="متحف ساره 2027"
            >
              متحف ساره <span className="text-[#EBD59A]">2027</span>
            </a>

            <nav className="hidden md:flex items-center gap-7" aria-label="أقسام المتحف">
              {NAV_ITEMS.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => switchTab(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`relative py-2 text-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active ? 'text-[#EBD59A] font-medium' : 'text-[#A9A18C] hover:text-[#F3E9D2]'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 left-0 h-[1.5px] bg-[#C6A45C]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setModal({ type: 'settings' })}
              aria-label="إعدادات المتحف"
              title="تخصيص المتحف"
              className="gold-btn w-10 h-10 flex items-center justify-center border border-[#C6A45C]/35 bg-[#0F1F1C]/85 text-[#EBD59A] shrink-0 cursor-pointer"
            >
              <Settings className="w-4 h-4" strokeWidth={1.6} />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main
          ref={pageContainerRef}
          className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 pb-24 md:pb-12"
        >
          {tab === 'today' && (
            <div className="space-y-8 sm:space-y-10">
              {/* Greeting & Date Ticket */}
              <div className="flex items-end justify-between gap-4 pt-2 sm:pt-6">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#C6A45C]">
                    <MuseumOrnament className="w-3.5 h-3.5" />
                    <span>متحفك الشخصي · ٢٠٢٧</span>
                  </div>
                  <h1 className="font-display text-4xl sm:text-6xl text-[#F3E9D2] leading-tight mt-2 balance-text">
                    {timeSnap.greeting}
                  </h1>
                  <p className="text-sm sm:text-base text-[#A9A18C] mt-1.5">
                    كل يوم لوحة جديدة في متحف حياتك.
                  </p>
                </div>

                <div className="border-r border-[#C6A45C]/35 pr-4 sm:pr-6 text-center shrink-0">
                  <span className="block text-[11px] sm:text-xs text-[#A9A18C]">
                    {timeSnap.clockLabel}
                  </span>
                  <strong className="block font-display text-3xl sm:text-4xl text-[#EBD59A] font-normal tabular-nums leading-tight">
                    {timeSnap.clock}
                  </strong>
                  <span className="block text-[11px] sm:text-xs text-[#A9A18C]">
                    {timeSnap.realDate}
                  </span>
                </div>
              </div>

              {/* Open Window onto the 2.5D Louvre Courtyard Scene */}
              <section
                ref={attachLouvreWindow}
                aria-label="ساحة اللوفر ثلاثية الأبعاد ونصف"
                className="relative h-[240px] sm:h-[320px] lg:h-[390px] border border-[#C6A45C]/45 overflow-hidden flex flex-col justify-between bg-transparent"
                style={{
                  boxShadow:
                    'inset 0 0 0 1px rgba(235, 213, 154, 0.14), 0 24px 60px rgba(0, 0, 0, 0.45)',
                }}
              >
                {webglFallback && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 flex items-center justify-center"
                    style={{
                      background:
                        timeSnap.mode === 'day'
                          ? 'linear-gradient(180deg, #5C8CA8 0%, #9EC0C8 55%, #C8BFA8 100%)'
                          : timeSnap.mode === 'dawn'
                          ? 'linear-gradient(180deg, #5C5377 0%, #C49396 58%, #E6BEA4 100%)'
                          : timeSnap.mode === 'sunset'
                          ? 'linear-gradient(180deg, #3B3154 0%, #A96B7D 58%, #E8AA82 100%)'
                          : 'linear-gradient(180deg, #0E1F34 0%, #1F3C54 58%, #344D5C 100%)',
                    }}
                  >
                    <svg viewBox="0 0 640 280" className="w-full h-full" preserveAspectRatio="xMidYMax slice">
                      <rect x="0" y="128" width="640" height="82" fill="#9E9280" opacity="0.72" />
                      <rect x="210" y="106" width="220" height="104" fill="#B5A68E" opacity="0.82" />
                      <polygon points="320,96 226,210 414,210" fill="#89B4C2" opacity="0.78" stroke="#EBD59A" strokeWidth="1.5" />
                      <polygon points="320,96 320,210 414,210" fill="#C7E1DD" opacity="0.45" />
                      <rect x="140" y="210" width="360" height="18" fill="#3B6275" opacity="0.7" />
                      <rect x="0" y="220" width="640" height="60" fill="#4C463E" opacity="0.82" />
                    </svg>
                  </div>
                )}

                <div className="relative z-10 flex items-start justify-between gap-2 p-3 sm:p-4">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#F3E9D2] bg-[#07110F]/76 border border-[#C6A45C]/40 px-3 py-1.5">
                    <MuseumOrnament className="w-3 h-3 text-[#EBD59A]" />
                    <span>اللوفر · باريس</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleCycleTheme}
                    aria-label="تغيير وقت المشهد للمعاينة"
                    title="تغيير وقت المشهد"
                    className="gold-btn inline-flex items-center gap-1.5 text-xs text-[#EBD59A] bg-[#07110F]/82 border border-[#C6A45C]/45 px-3 py-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {state.theme === 'auto' ? (
                      <>
                        <Clock className="w-3.5 h-3.5" />
                        <span>تلقائي</span>
                      </>
                    ) : (
                      <>
                        <Sun className="w-3.5 h-3.5" />
                        <span>{MOOD_LABELS[timeSnap.mode]}</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="relative z-10 flex items-center justify-between gap-3 px-4 py-2.5 bg-[#07110F]/84 border-t border-[#C6A45C]/30 text-xs">
                  <span className="text-[#F3E9D2] font-medium">ركنك في ساحة اللوفر</span>
                  <span className="text-[#A9A18C]">
                    {MOOD_LABELS[timeSnap.mode]} ·{' '}
                    {state.theme === 'auto' ? 'حسب ساعتك' : 'معاينة الأجواء'}
                  </span>
                </div>
              </section>

              {/* Daily Ticket & Date Picker Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#C6A45C]/25 pb-5">
                <div>
                  <span className="text-xs text-[#C6A45C]">تذكرتك اليومية</span>
                  <h2 className="font-display text-2xl sm:text-3xl text-[#F3E9D2] mt-0.5">
                    {labelDate(selected)}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSetDate(shiftDate(selected, -1))}
                    disabled={selected === '2027-01-01'}
                    aria-label="اليوم السابق"
                    className="gold-btn w-10 h-10 flex items-center justify-center border border-[#C6A45C]/35 bg-[#0F1F1C]/85 text-[#EBD59A] shrink-0 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <input
                    type="date"
                    id="dayPicker"
                    value={selected}
                    min="2027-01-01"
                    max="2027-12-31"
                    aria-label="اختيار يوم"
                    onChange={(e) => handleSetDate(e.target.value)}
                    className="flex-1 min-w-0 sm:flex-none sm:w-[162px] px-2.5 sm:px-3 py-2 bg-[#0F1F1C]/88 border border-[#C6A45C]/35 text-xs sm:text-sm text-[#F3E9D2] tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => handleSetDate(shiftDate(selected, 1))}
                    disabled={selected === '2027-12-31'}
                    aria-label="اليوم التالي"
                    className="gold-btn w-10 h-10 flex items-center justify-center border border-[#C6A45C]/35 bg-[#0F1F1C]/85 text-[#EBD59A] shrink-0 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = startDate();
                      handleSetDate(d);
                      if (toIso(new Date()).slice(0, 4) !== '2027') {
                        notify('تم فتح أقرب يوم في سنة ٢٠٢٧');
                      }
                    }}
                    className="gold-btn px-4 py-2 text-xs sm:text-sm font-medium border border-[#C6A45C]/45 bg-[#0F1F1C]/85 text-[#EBD59A] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    اليوم
                  </button>
                </div>
              </div>

              {/* Habits Gallery + Featured Month Exhibit */}
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(290px,1fr)] gap-8 items-start">
                <HabitGallery
                  habits={state.habits}
                  doneIds={currentDay.done}
                  reducedMotion={reducedMotion}
                  onToggle={handleToggleHabit}
                  onShowStory={(art, habitLabel) =>
                    setModal({ type: 'art', art, habitLabel })
                  }
                  onOpenSettings={() => setModal({ type: 'settings' })}
                />

                <aside className="lg:border-r lg:border-[#C6A45C]/25 lg:pr-7 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl sm:text-[28px] text-[#F3E9D2] leading-tight">
                        قاعة هذا الشهر
                      </h2>
                      <p className="text-sm text-[#A9A18C] mt-1">
                        {featuredArt.city} · {MONTHS[monthIdx]}
                      </p>
                    </div>
                    <MuseumOrnament className="w-5 h-5 text-[#C6A45C] mt-1 shrink-0" />
                  </div>

                  <button
                    type="button"
                    onClick={() => setModal({ type: 'art', art: featuredArt })}
                    onPointerMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      const tx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
                      const ty = ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1;
                      canvasRef.current?.setReliefTilt(tx, ty);
                    }}
                    onPointerLeave={() => canvasRef.current?.setReliefTilt(0, 0)}
                    className="gold-btn museum-panel w-full text-right overflow-hidden group cursor-pointer"
                  >
                    {/* Live 3D InstancedMesh Voxel Relief Window */}
                    <div
                      ref={attachReliefWindow}
                      className="relative w-full aspect-[4/4.2] max-h-[340px] bg-transparent flex items-center justify-center overflow-hidden"
                    >
                      {webglFallback && (
                        <div className="p-5 w-full h-full flex items-center justify-center bg-gradient-to-b from-[#0A1815] to-[#0F1F1C]">
                          <div className="carved-frame w-[78%] max-w-[240px]">
                            <div className="carved-frame-inner">
                              <div className="carved-frame-lip">
                                <PixelPainting
                                  art={featuredArt}
                                  mode="pixel"
                                  gridSize={224}
                                  loading="eager"
                                  className="w-full max-h-[260px] object-contain mx-auto block"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="px-4 py-3.5 border-t border-[#C6A45C]/25 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="block text-xs text-[#C6A45C]">
                          {featuredArt.museum}
                        </span>
                        <h3 className="font-display text-xl text-[#F3E9D2] truncate mt-0.5">
                          {featuredArt.title}
                        </h3>
                        <p className="text-xs text-[#A9A18C] truncate">
                          {featuredArt.artist} · {featuredArt.year}
                        </p>
                      </div>
                      <ArrowUpLeft className="w-4 h-4 text-[#EBD59A] shrink-0" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModal({ type: 'month', index: monthIdx })}
                    className="gold-btn w-full py-2.5 text-sm font-medium border border-[#C6A45C]/45 bg-[#0F1F1C]/90 text-[#EBD59A] cursor-pointer"
                  >
                    تجوّلي في القاعة
                  </button>
                </aside>
              </div>

              {/* Daily Museum Note */}
              <section className="museum-panel p-5 sm:p-8 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl sm:text-[28px] text-[#F3E9D2]">
                      ملاحظة في دفتر المتحف
                    </h2>
                    <p className="text-sm text-[#A9A18C] mt-1">
                      ما اللحظة التي أودّ الاحتفاظ بها من هذا اليوم؟
                    </p>
                  </div>
                  <Feather className="w-5 h-5 text-[#C6A45C] shrink-0 mt-1" strokeWidth={1.4} />
                </div>

                <textarea
                  id="dailyNote"
                  value={currentDay.note}
                  onChange={(e) => handleNoteChange(e.target.value)}
                  placeholder="اكتبي ما تشائين هنا..."
                  aria-label="ملاحظات اليوم"
                  rows={3}
                  className="archive-textarea w-full min-h-[112px] px-3 py-1 border border-[#C6A45C]/25 text-sm sm:text-base text-[#F3E9D2] placeholder:text-[#A9A18C]/65 resize-y"
                />

                <div className="flex items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#A9A18C]">
                    {storageOK
                      ? 'تُحفظ تلقائيًا على هذا الجهاز'
                      : 'تعذر الحفظ المحلي. نزّلي نسخة احتياطية من الإعدادات.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className="gold-btn px-5 py-2 text-xs sm:text-sm font-medium bg-[#C6A45C] text-[#07110F] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    حفظ الذكرى
                  </button>
                </div>
              </section>
            </div>
          )}

          {tab === 'year' && (
            <YearHalls
              state={state}
              reducedMotion={reducedMotion}
              onOpenMonth={(index) => setModal({ type: 'month', index })}
              onScrollProgress={handleHallScroll}
            />
          )}

          {tab === 'goals' && (
            <GoalsView
              goals={state.goals}
              onAddGoal={handleAddGoal}
              onToggleGoal={handleToggleGoal}
              onEditGoal={(goal) => setEditingGoal(goal)}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {tab === 'journal' && (
            <JournalView
              state={state}
              onOpenDay={(iso) => {
                handleSetDate(iso);
                switchTab('today');
              }}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="max-w-[1200px] w-full mx-auto px-4 sm:px-6 pb-24 md:pb-10 pt-4 text-center text-xs sm:text-sm text-[#A9A18C] border-t border-[#C6A45C]/18">
          متحف ساره ٢٠٢٧ <span className="mx-2 text-[#C6A45C]">·</span> للخطوات الصغيرة قيمة فنية.{' '}
          <button
            type="button"
            onClick={() => setModal({ type: 'credits' })}
            className="text-[#EBD59A] underline underline-offset-4 hover:text-[#F3E9D2] cursor-pointer"
          >
            مصادر اللوحات
          </button>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="أقسام المتحف"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-[#07110F]/95 border-t border-[#C6A45C]/30 flex items-center justify-around"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          const Icon =
            item.id === 'today'
              ? Home
              : item.id === 'year'
              ? LayoutGrid
              : item.id === 'goals'
              ? CalendarDays
              : Feather;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 text-[11px] cursor-pointer transition-colors ${
                active ? 'text-[#EBD59A] font-medium' : 'text-[#A9A18C]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={active ? 2 : 1.5} />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals */}
      <MuseumModals
        modal={modal}
        state={state}
        selectedDate={selected}
        reducedMotion={reducedMotion}
        onClose={() => setModal({ type: 'none' })}
        onSelectDate={(iso) => {
          handleSetDate(iso);
          switchTab('today');
        }}
        onUpdateHabits={(habits) =>
          commitState((prev) => ({ ...prev, habits }))
        }
        onImportState={(next) => {
          commitState(() => next);
        }}
        onNotify={notify}
        onRequestConfirm={setConfirmReq}
      />

      <ConfirmDialog request={confirmReq} onClose={() => setConfirmReq(null)} />
      <EditGoalDialog
        goal={editingGoal}
        onSave={handleSaveEditedGoal}
        onClose={() => setEditingGoal(null)}
      />

      {/* Luxury Toast */}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-20 md:bottom-7 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#0F1F1C] border border-[#C6A45C]/55 text-[#EBD59A] text-xs sm:text-sm max-w-[calc(100vw-32px)] text-center transition-all duration-300 pointer-events-none ${
          toast.show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
        style={{ boxShadow: '0 12px 32px rgba(0,0,0,0.55)' }}
      >
        {toast.msg}
      </div>
    </div>
  );
}
