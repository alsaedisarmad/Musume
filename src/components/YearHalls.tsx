import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ART, imgPath, MONTHS, MuseumState } from '../data/museum';
import { ar } from '../lib/dates';

interface YearHallsProps {
  state: MuseumState;
  reducedMotion: boolean;
  onOpenMonth: (index: number) => void;
  onScrollProgress: (progress: number) => void;
}

export function YearHalls({
  state,
  reducedMotion,
  onOpenMonth,
  onScrollProgress,
}: YearHallsProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  let unlockedCount = 0;
  let visitedDays = 0;
  let notesCount = 0;
  Object.values(state.days).forEach((d) => {
    unlockedCount += d.done.length;
    if (d.done.length || d.note.trim()) visitedDays++;
    if (d.note.trim()) notesCount++;
  });

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    let rafPending = false;
    const updateProgress = () => {
      rafPending = false;
      const maxScroll = Math.max(1, el.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      onScrollProgress(progress);
    };
    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(updateProgress);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    updateProgress();

    const cards = el.querySelectorAll('.hall-card');
    if (!reducedMotion && cards.length) {
      gsap.fromTo(
        cards,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.36,
          stagger: 0.028,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        }
      );
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, [onScrollProgress, reducedMotion]);

  return (
    <section ref={sectionRef} className="space-y-8 pb-8">
      <div className="pt-4 sm:pt-8 max-w-2xl">
        <div className="text-xs text-[#C6A45C] mb-2">رحلة إلى اثني عشر متحفًا</div>
        <h1 className="font-display text-4xl sm:text-5xl text-[#F3E9D2] leading-tight balance-text">
          قاعات سنة ٢٠٢٧
        </h1>
        <p className="text-sm sm:text-base text-[#A9A18C] mt-3 leading-relaxed">
          لكل شهر وجهة، ولكل وجهة قصة فنية. اختاري قاعة لتفتحي تقويمها ولوحتها.
        </p>
      </div>

      {/* Yearly stats strip */}
      <div className="museum-panel grid grid-cols-3 divide-x divide-x-reverse divide-[#C6A45C]/25">
        <div className="py-5 px-3 text-center">
          <span className="block text-xs text-[#A9A18C]">لوحات كشفتِها</span>
          <strong className="block font-display text-3xl sm:text-4xl text-[#EBD59A] font-normal tabular-nums mt-1">
            {ar(unlockedCount)}
          </strong>
        </div>
        <div className="py-5 px-3 text-center">
          <span className="block text-xs text-[#A9A18C]">أيام زرتِها</span>
          <strong className="block font-display text-3xl sm:text-4xl text-[#EBD59A] font-normal tabular-nums mt-1">
            {ar(visitedDays)}
          </strong>
        </div>
        <div className="py-5 px-3 text-center">
          <span className="block text-xs text-[#A9A18C]">ذكريات كتبتِها</span>
          <strong className="block font-display text-3xl sm:text-4xl text-[#EBD59A] font-normal tabular-nums mt-1">
            {ar(notesCount)}
          </strong>
        </div>
      </div>

      {/* 12 Museum Halls Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
        {ART.map((a, idx) => (
          <button
            key={a.id}
            type="button"
            onClick={() => onOpenMonth(idx)}
            className="hall-card gold-btn museum-panel group text-right overflow-hidden flex flex-col cursor-pointer"
          >
            <div className="p-2.5 pb-0">
              <div className="carved-frame-compact">
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#0A1512]">
                  <img
                    src={imgPath(a)}
                    alt={a.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              </div>
            </div>
            <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-1">
              <span className="text-[11px] text-[#C6A45C]">
                {MONTHS[idx]} · {a.city}
              </span>
              <strong className="font-display text-lg sm:text-xl text-[#F3E9D2] font-normal leading-snug">
                {a.museum}
              </strong>
              <span className="text-xs text-[#A9A18C]">{a.title}</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
