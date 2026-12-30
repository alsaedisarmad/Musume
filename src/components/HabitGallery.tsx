import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Check, Plus } from 'lucide-react';
import { ArtWork, byArt, HabitItem } from '../data/museum';
import { ar } from '../lib/dates';
import { HabitIcon } from './Icons';
import { PixelPainting } from './PixelPainting';

interface HabitCardProps {
  habit: HabitItem;
  art: ArtWork;
  completed: boolean;
  reducedMotion: boolean;
  onToggle: (habit: HabitItem, art: ArtWork, nextDone: boolean) => void;
  onShowStory: (art: ArtWork, habitLabel: string) => void;
}

function HabitCard({
  habit,
  art,
  completed,
  reducedMotion,
  onToggle,
  onShowStory,
}: HabitCardProps) {
  const leftRef = useRef<HTMLDivElement | null>(null);
  const rightRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const prevRef = useRef(completed);
  const [scanTick, setScanTick] = useState(0);

  useEffect(() => {
    const left = leftRef.current;
    const right = rightRef.current;
    const icon = iconRef.current;
    const glow = glowRef.current;
    if (!left || !right) return;

    const changed = prevRef.current !== completed;
    prevRef.current = completed;

    if (reducedMotion || !changed) {
      gsap.set(left, { xPercent: completed ? -102 : 0, opacity: completed ? 0.1 : 1 });
      gsap.set(right, { xPercent: completed ? 102 : 0, opacity: completed ? 0.1 : 1 });
      if (icon) gsap.set(icon, { opacity: completed ? 0 : 1, scale: completed ? 0.85 : 1 });
      if (glow) gsap.set(glow, { opacity: 0 });
      return;
    }

    const tl = gsap.timeline();
    if (completed) {
      setScanTick((t) => t + 1);
      if (icon) tl.to(icon, { opacity: 0, scale: 0.84, duration: 0.22, ease: 'power2.in' }, 0);
      tl.to(
        left,
        { xPercent: -102, opacity: 0.08, duration: 0.72, ease: 'power3.inOut' },
        0.04
      );
      tl.to(
        right,
        { xPercent: 102, opacity: 0.08, duration: 0.72, ease: 'power3.inOut' },
        0.04
      );
      if (glow) {
        tl.fromTo(
          glow,
          { opacity: 0.62 },
          { opacity: 0, duration: 0.9, ease: 'power2.out' },
          0.08
        );
      }
    } else {
      tl.to(
        [left, right],
        { xPercent: 0, opacity: 1, duration: 0.58, ease: 'power3.inOut' },
        0
      );
      if (icon) {
        tl.to(icon, { opacity: 1, scale: 1, duration: 0.32, ease: 'power2.out' }, 0.28);
      }
    }
  }, [completed, reducedMotion]);

  return (
    <article
      className={`museum-panel flex flex-col gap-3 p-3 transition-colors duration-300 ${
        completed ? 'border-[#EBD59A]/65' : 'border-[#C6A45C]/25'
      }`}
    >
      <button
        type="button"
        onClick={() => onToggle(habit, art, !completed)}
        aria-pressed={completed}
        aria-label={`${habit.label}، ${completed ? 'منجزة، إلغاء الإنجاز' : 'إنجاز العادة'}`}
        className="flex flex-col gap-3 text-right w-full group cursor-pointer"
      >
        <div className="carved-frame-compact w-full">
          <div className="relative w-full aspect-[1.24/1] overflow-hidden bg-[#0A1512]">
            <PixelPainting
              art={art}
              mode="pixel"
              gridSize={192}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />

            {/* Soft golden bloom flash on curtain reveal */}
            <div
              ref={glowRef}
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none z-[2]"
              style={{
                opacity: 0,
                background:
                  'radial-gradient(circle at center, rgba(235,213,154,0.75) 0%, rgba(198,164,92,0.2) 55%, transparent 80%)',
              }}
            />

            {/* Holographic gold scan line sweep when completed */}
            {scanTick > 0 && completed && (
              <div key={scanTick} aria-hidden="true" className="holo-scan-line" />
            )}

            {/* Pixel burgundy velvet curtains parting left/right */}
            <div ref={leftRef} aria-hidden="true" className="velvet-curtain-half velvet-curtain-left" />
            <div ref={rightRef} aria-hidden="true" className="velvet-curtain-half velvet-curtain-right" />
            <div aria-hidden="true" className="velvet-valance" />

            {/* Subtle center motif while hidden */}
            <div
              ref={iconRef}
              aria-hidden="true"
              className="absolute inset-0 z-[5] flex flex-col items-center justify-center gap-1.5 text-[#EBD59A] pointer-events-none"
            >
              <HabitIcon icon={habit.icon} id={habit.id} className="w-6 h-6" />
              <span className="text-[11px] font-medium tracking-wide text-[#F3E9D2]/90">
                لوحة مخفية
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[15px] font-medium text-[#F3E9D2] break-words">
            {habit.label}
          </span>
          <span
            className={`w-6 h-6 shrink-0 flex items-center justify-center border transition-colors duration-200 ${
              completed
                ? 'bg-[#C6A45C] border-[#EBD59A] text-[#07110F]'
                : 'border-[#C6A45C]/40 text-[#A9A18C]'
            }`}
          >
            {completed ? <Check className="w-3.5 h-3.5" strokeWidth={2.5} /> : null}
          </span>
        </div>

        <span className="text-xs text-[#A9A18C] min-h-[18px] truncate">
          {completed ? art.title : 'بانتظار الإنجاز'}
        </span>
      </button>

      {completed && (
        <button
          type="button"
          onClick={() => onShowStory(art, habit.label)}
          className="text-xs font-medium text-[#EBD59A] hover:text-[#F3E9D2] text-right pt-1 border-t border-[#C6A45C]/20 cursor-pointer transition-colors"
        >
          تأمّلي اللوحة وقصتها
        </button>
      )}
    </article>
  );
}

interface HabitGalleryProps {
  habits: HabitItem[];
  doneIds: string[];
  reducedMotion: boolean;
  onToggle: (habit: HabitItem, art: ArtWork, nextDone: boolean) => void;
  onShowStory: (art: ArtWork, habitLabel: string) => void;
  onOpenSettings: () => void;
}

export function HabitGallery({
  habits,
  doneIds,
  reducedMotion,
  onToggle,
  onShowStory,
  onOpenSettings,
}: HabitGalleryProps) {
  const doneSet = new Set(doneIds);
  const count = habits.filter((h) => doneSet.has(h.id)).length;
  const total = habits.length;
  const pct = total ? Math.round((count / total) * 100) : 0;

  return (
    <section className="w-full">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-[28px] text-[#F3E9D2] leading-tight">
            معرض عاداتك
          </h2>
          <p className="text-sm text-[#A9A18C] mt-1">
            أنجزي عادة، واكشفي تحفتها الفنية.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="gold-btn text-xs sm:text-sm font-medium text-[#EBD59A] hover:text-[#F3E9D2] border border-[#C6A45C]/35 px-3 py-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          تخصيص العادات +
        </button>
      </div>

      {/* Engraved gold progress hairline */}
      <div className="flex items-center gap-3 text-xs sm:text-sm text-[#A9A18C] mb-5 tabular-nums">
        <span className="whitespace-nowrap">
          {ar(count)} من {ar(total)} لوحات
        </span>
        <div className="h-[4px] flex-1 bg-[#C6A45C]/18 overflow-hidden border border-[#C6A45C]/25">
          <div
            className="h-full gold-progress-fill transition-all duration-700 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="whitespace-nowrap text-[#EBD59A]">{ar(pct)}٪</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {habits.map((h) => (
          <HabitCard
            key={h.id}
            habit={h}
            art={byArt(h.art)}
            completed={doneSet.has(h.id)}
            reducedMotion={reducedMotion}
            onToggle={onToggle}
            onShowStory={onShowStory}
          />
        ))}
        <button
          type="button"
          onClick={onOpenSettings}
          className="gold-btn border border-dashed border-[#C6A45C]/40 bg-[#0F1F1C]/45 hover:bg-[#0F1F1C]/80 flex flex-col items-center justify-center gap-2 min-h-[170px] p-4 text-[#A9A18C] hover:text-[#EBD59A] cursor-pointer"
        >
          <Plus className="w-6 h-6 text-[#C6A45C]" strokeWidth={1.5} />
          <span className="text-sm font-medium">عادة جديدة</span>
        </button>
      </div>
    </section>
  );
}
