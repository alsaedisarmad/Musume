import { useState } from 'react';
import { ArrowUpLeft, Feather } from 'lucide-react';
import { MONTHS, MuseumState } from '../data/museum';
import { labelDate } from '../lib/dates';

interface JournalViewProps {
  state: MuseumState;
  onOpenDay: (iso: string) => void;
}

export function JournalView({ state, onOpenDay }: JournalViewProps) {
  const [filter, setFilter] = useState('all');

  const keys = Object.keys(state.days)
    .filter(
      (k) =>
        state.days[k]?.note.trim() &&
        (filter === 'all' || k.slice(5, 7) === filter)
    )
    .sort()
    .reverse();

  return (
    <section className="space-y-8 pb-8">
      <div className="pt-4 sm:pt-8 max-w-2xl">
        <div className="text-xs text-[#C6A45C] mb-2">أرشيف المتحف</div>
        <h1 className="font-display text-4xl sm:text-5xl text-[#F3E9D2] leading-tight balance-text">
          دفتر الذكريات
        </h1>
        <p className="text-sm sm:text-base text-[#A9A18C] mt-3 leading-relaxed">
          هنا تحتفظين باللحظات التي كتبتِها عبر السنة.
        </p>
      </div>

      <div className="flex items-center gap-4 max-w-sm">
        <label htmlFor="journalMonth" className="text-sm text-[#EBD59A] whitespace-nowrap">
          الشهر
        </label>
        <select
          id="journalMonth"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="flex-1 px-4 py-2.5 bg-[#0F1F1C]/90 border border-[#C6A45C]/40 text-sm text-[#F3E9D2]"
        >
          <option value="all">كل السنة</option>
          {MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1).padStart(2, '0')}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {keys.length === 0 ? (
        <div className="museum-panel py-14 px-6 text-center text-[#A9A18C] flex flex-col items-center gap-3">
          <Feather className="w-7 h-7 text-[#C6A45C]" strokeWidth={1.4} />
          <p className="text-sm sm:text-base max-w-md leading-relaxed">
            صفحات تنتظر ذكرياتك. اكتبي أول ملاحظة من جولة اليوم.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {keys.map((key) => (
            <article
              key={key}
              className="museum-panel p-5 sm:p-7 space-y-3 border-[#C6A45C]/30"
            >
              <div className="flex items-center justify-between gap-4 border-b border-[#C6A45C]/20 pb-3">
                <h3 className="font-display text-xl sm:text-2xl text-[#EBD59A]">
                  {labelDate(key)}
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenDay(key)}
                  className="gold-btn inline-flex items-center gap-1.5 text-xs sm:text-sm text-[#EBD59A] hover:text-[#F3E9D2] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>فتح اليوم</span>
                  <ArrowUpLeft className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-sm sm:text-base text-[#F3E9D2]/92 leading-loose whitespace-pre-wrap break-words">
                {state.days[key].note}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
