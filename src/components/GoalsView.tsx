import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { GoalItem } from '../data/museum';
import { MuseumOrnament } from './Icons';

interface GoalsViewProps {
  goals: GoalItem[];
  onAddGoal: (label: string) => void;
  onToggleGoal: (id: string, done: boolean) => void;
  onEditGoal: (goal: GoalItem) => void;
  onDeleteGoal: (id: string) => void;
}

export function GoalsView({
  goals,
  onAddGoal,
  onToggleGoal,
  onEditGoal,
  onDeleteGoal,
}: GoalsViewProps) {
  const [input, setInput] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = input.trim();
    if (!label) return;
    onAddGoal(label.slice(0, 160));
    setInput('');
  };

  return (
    <section className="space-y-8 pb-8">
      <div className="pt-4 sm:pt-8 max-w-2xl">
        <div className="text-xs text-[#C6A45C] mb-2">معرض طموحاتك</div>
        <h1 className="font-display text-4xl sm:text-5xl text-[#F3E9D2] leading-tight balance-text">
          أهداف ساره
        </h1>
        <p className="text-sm sm:text-base text-[#A9A18C] mt-3 leading-relaxed">
          ما الذي تريدين صنعه في ٢٠٢٧؟ ضعي أهدافك الخاصة واستمري بخطواتك الصغيرة.
        </p>
      </div>

      <div className="museum-panel p-5 sm:p-8 space-y-6">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="اكتبي هدفًا جديدًا..."
            aria-label="هدف جديد"
            maxLength={160}
            required
            className="flex-1 min-w-0 px-4 py-3 bg-[#07110F]/80 border border-[#C6A45C]/35 text-sm sm:text-base text-[#F3E9D2] placeholder:text-[#A9A18C]/70"
          />
          <button
            type="submit"
            className="gold-btn inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#C6A45C] text-[#07110F] font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة هدف</span>
          </button>
        </form>

        {goals.length === 0 ? (
          <div className="py-12 px-4 text-center text-[#A9A18C] flex flex-col items-center gap-3 border border-dashed border-[#C6A45C]/25">
            <MuseumOrnament className="w-7 h-7 text-[#C6A45C]" />
            <p className="text-sm sm:text-base max-w-md leading-relaxed">
              لم تضيفي أهدافًا بعد. ابدئي بما يهمك فعلًا، واتركي لنفسك مساحة للتغيير.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {goals.map((goal) => (
              <div
                key={goal.id}
                className={`brass-plaque-plate flex items-center gap-3.5 px-4 py-3.5 transition-opacity duration-300 ${
                  goal.done ? 'opacity-70' : ''
                }`}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={goal.done}
                  aria-label={goal.label}
                  onClick={() => onToggleGoal(goal.id, !goal.done)}
                  className={`gold-btn w-6 h-6 shrink-0 flex items-center justify-center border cursor-pointer ${
                    goal.done
                      ? 'bg-[#C6A45C] border-[#EBD59A] text-[#07110F]'
                      : 'border-[#C6A45C]/55 bg-[#07110F]/60 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                </button>
                <span
                  className={`flex-1 text-sm sm:text-base break-words ${
                    goal.done ? 'line-through text-[#A9A18C]' : 'text-[#F3E9D2]'
                  }`}
                >
                  {goal.label}
                </span>
                <button
                  type="button"
                  onClick={() => onEditGoal(goal)}
                  aria-label="تعديل الهدف"
                  className="gold-btn inline-flex items-center gap-1 text-xs text-[#EBD59A] hover:text-[#F3E9D2] px-2.5 py-1.5 border border-[#C6A45C]/25 cursor-pointer whitespace-nowrap"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteGoal(goal.id)}
                  aria-label="حذف الهدف"
                  className="gold-btn w-9 h-9 flex items-center justify-center text-[#D79092] border border-[#C6A45C]/25 hover:border-[#D79092] cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
