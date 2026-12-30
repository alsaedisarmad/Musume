import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Download, ExternalLink, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  ART,
  ArtWork,
  HabitItem,
  MONTHS,
  MuseumState,
  WEEKDAYS,
} from '../data/museum';
import { ar, labelDate, toIso } from '../lib/dates';
import { exportMuseumBackup, validateImportedState } from '../lib/storage';
import { PixelPainting } from './PixelPainting';

export type ModalState =
  | { type: 'none' }
  | { type: 'art'; art: ArtWork; habitLabel?: string }
  | { type: 'month'; index: number }
  | { type: 'settings' }
  | { type: 'credits' };

interface MuseumModalsProps {
  modal: ModalState;
  state: MuseumState;
  selectedDate: string;
  reducedMotion: boolean;
  onClose: () => void;
  onSelectDate: (iso: string) => void;
  onUpdateHabits: (habits: HabitItem[]) => void;
  onImportState: (next: MuseumState) => void;
  onNotify: (msg: string) => void;
  onRequestConfirm: (opts: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  }) => void;
}

export function MuseumModals({
  modal,
  state,
  selectedDate,
  reducedMotion,
  onClose,
  onSelectDate,
  onUpdateHabits,
  onImportState,
  onNotify,
  onRequestConfirm,
}: MuseumModalsProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const artRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [newHabitLabel, setNewHabitLabel] = useState('');
  const [artMode, setArtMode] = useState<'pixel' | 'original'>('pixel');

  useEffect(() => {
    if (modal.type === 'art' || modal.type === 'month') {
      setArtMode('pixel');
    }
  }, [modal]);

  useEffect(() => {
    if (modal.type === 'none') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';

    if (!reducedMotion && cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, y: 24, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.42, ease: 'power3.out' }
      );
      if (artRef.current) {
        gsap.fromTo(
          artRef.current,
          { scale: 0.9, y: 14, opacity: 0.6 },
          { scale: 1, y: 0, opacity: 1, duration: 0.56, ease: 'power3.out', delay: 0.05 }
        );
      }
    }

    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [modal, onClose, reducedMotion]);

  if (modal.type === 'none') return null;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      const parsed = JSON.parse(await file.text());
      if (!validateImportedState(parsed)) {
        throw new Error('invalid');
      }
      onRequestConfirm({
        title: 'استيراد النسخة الاحتياطية',
        message: 'استبدال البيانات المحلية بالنسخة الاحتياطية؟',
        confirmLabel: 'استبدال البيانات',
        onConfirm: () => {
          onImportState(parsed);
          onNotify('تم استيراد النسخة الاحتياطية');
        },
      });
    } catch {
      onNotify('الملف غير صالح. اختاري نسخة من المتحف.');
    }
  };

  const addHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newHabitLabel.trim();
    if (!label) return;
    const next: HabitItem[] = [
      ...state.habits,
      {
        id: 'h' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        label: label.slice(0, 70),
        art: ART[state.habits.length % ART.length].id,
        icon: 'spark',
      },
    ];
    onUpdateHabits(next);
    setNewHabitLabel('');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6 bg-[#040B09]/84"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        className="museum-panel-strong relative w-full max-w-2xl max-h-[90dvh] overflow-y-auto p-5 sm:p-8 text-[#F3E9D2]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="gold-btn sticky top-0 float-left z-10 w-10 h-10 flex items-center justify-center border border-[#C6A45C]/40 bg-[#07110F]/95 text-[#EBD59A] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {modal.type === 'art' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="text-xs text-[#C6A45C]">
                {modal.habitLabel ? `لوحة إنجاز · ${modal.habitLabel}` : modal.art.museum}
              </div>
              <div
                role="group"
                aria-label="نمط عرض اللوحة"
                className="inline-flex border border-[#C6A45C]/40 bg-[#07110F]/80 p-0.5 text-xs"
              >
                <button
                  type="button"
                  onClick={() => setArtMode('pixel')}
                  aria-pressed={artMode === 'pixel'}
                  className={`px-3 py-1 cursor-pointer transition-colors ${
                    artMode === 'pixel'
                      ? 'bg-[#C6A45C] text-[#07110F] font-semibold'
                      : 'text-[#A9A18C] hover:text-[#F3E9D2]'
                  }`}
                >
                  بكسل
                </button>
                <button
                  type="button"
                  onClick={() => setArtMode('original')}
                  aria-pressed={artMode === 'original'}
                  className={`px-3 py-1 cursor-pointer transition-colors ${
                    artMode === 'original'
                      ? 'bg-[#C6A45C] text-[#07110F] font-semibold'
                      : 'text-[#A9A18C] hover:text-[#F3E9D2]'
                  }`}
                >
                  الأصلية
                </button>
              </div>
            </div>
            <div ref={artRef} className="max-w-sm mx-auto my-4">
              <div className="carved-frame">
                <div className="carved-frame-inner">
                  <div className="carved-frame-lip">
                    <PixelPainting
                      art={modal.art}
                      mode={artMode}
                      gridSize={224}
                      loading="eager"
                      alt={`${modal.art.title} — ${modal.art.artist}`}
                      className="w-full max-h-[380px] object-contain mx-auto block"
                    />
                  </div>
                </div>
              </div>
            </div>
            <h2 className="font-display text-3xl text-[#F3E9D2]">{modal.art.title}</h2>
            <div className="text-sm text-[#EBD59A]">
              {modal.art.artist} · {modal.art.year} · {modal.art.city}
            </div>
            <p className="text-sm sm:text-base text-[#A9A18C] leading-loose">
              {modal.art.description}
            </p>
            <a
              href={modal.art.source}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm text-[#EBD59A] underline underline-offset-4 hover:text-[#F3E9D2] pt-2"
            >
              <span>مصدر العمل الفني</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {modal.type === 'month' && (() => {
          const a = ART[modal.index];
          const firstDay = new Date(2027, modal.index, 1).getDay();
          const daysInMonth = new Date(2027, modal.index + 1, 0).getDate();

          return (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <div className="text-xs text-[#C6A45C]">
                    {MONTHS[modal.index]} ٢٠٢٧ · {a.city}
                  </div>
                  <h2 className="font-display text-3xl text-[#F3E9D2] mt-1">{a.museum}</h2>
                </div>
                <div
                  role="group"
                  aria-label="نمط عرض اللوحة"
                  className="inline-flex border border-[#C6A45C]/40 bg-[#07110F]/80 p-0.5 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => setArtMode('pixel')}
                    aria-pressed={artMode === 'pixel'}
                    className={`px-3 py-1 cursor-pointer transition-colors ${
                      artMode === 'pixel'
                        ? 'bg-[#C6A45C] text-[#07110F] font-semibold'
                        : 'text-[#A9A18C] hover:text-[#F3E9D2]'
                    }`}
                  >
                    بكسل
                  </button>
                  <button
                    type="button"
                    onClick={() => setArtMode('original')}
                    aria-pressed={artMode === 'original'}
                    className={`px-3 py-1 cursor-pointer transition-colors ${
                      artMode === 'original'
                        ? 'bg-[#C6A45C] text-[#07110F] font-semibold'
                        : 'text-[#A9A18C] hover:text-[#F3E9D2]'
                    }`}
                  >
                    الأصلية
                  </button>
                </div>
              </div>

              <div ref={artRef} className="max-w-md mx-auto">
                <div className="carved-frame">
                  <div className="carved-frame-inner">
                    <div className="carved-frame-lip">
                      <PixelPainting
                        art={a}
                        mode={artMode}
                        gridSize={224}
                        loading="eager"
                        alt={`${a.title} — ${a.artist}`}
                        className="w-full max-h-[300px] object-contain mx-auto block"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-display text-2xl text-[#F3E9D2]">{a.title}</h3>
                <div className="text-xs sm:text-sm text-[#EBD59A] mt-1">
                  {a.artist} · {a.year}
                </div>
                <p className="text-sm sm:text-base text-[#A9A18C] leading-loose mt-3">
                  {a.description}
                </p>
                <a
                  href={a.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm text-[#EBD59A] underline underline-offset-4 hover:text-[#F3E9D2] mt-3"
                >
                  <span>مصدر العمل الفني</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>

              <div className="border-t border-[#C6A45C]/25 pt-4">
                <h3 className="font-display text-xl text-[#F3E9D2] mb-2">
                  أعمال أخرى في مجموعة المتحف
                </h3>
                <ul className="space-y-1.5 text-sm text-[#A9A18C] pr-5 list-disc">
                  {a.more.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#C6A45C]/25 pt-4">
                <h3 className="font-display text-xl text-[#F3E9D2] mb-3">
                  اختاري يومًا لزيارة القاعة
                </h3>
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {WEEKDAYS.map((w) => (
                    <span key={w} className="text-xs text-[#A9A18C] py-1">
                      {w}
                    </span>
                  ))}
                  {Array.from({ length: firstDay }).map((_, idx) => (
                    <span key={`empty-${idx}`} />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, idx) => {
                    const dayNum = idx + 1;
                    const key = toIso(new Date(2027, modal.index, dayNum));
                    const d = state.days[key];
                    const visited = !!(d && (d.done.length || d.note.trim()));
                    const isCurrent = key === selectedDate;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          onSelectDate(key);
                          onClose();
                        }}
                        aria-label={`${labelDate(key)}${visited ? '، تمت زيارة اليوم' : ''}`}
                        className={`gold-btn py-2 text-sm tabular-nums border cursor-pointer ${
                          isCurrent
                            ? 'bg-[#C6A45C] text-[#07110F] border-[#EBD59A] font-semibold'
                            : visited
                            ? 'bg-[#17302A] text-[#EBD59A] border-[#C6A45C]/75'
                            : 'bg-[#07110F]/45 text-[#F3E9D2] border-[#C6A45C]/20 hover:border-[#C6A45C]/60'
                        }`}
                      >
                        {ar(dayNum)}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[#A9A18C] mt-3">
                  الأيام ذات الإطار الذهبي تحتوي على إنجاز أو ذكرى.
                </p>
              </div>
            </div>
          );
        })()}

        {modal.type === 'settings' && (
          <div className="space-y-5">
            <div>
              <div className="text-xs text-[#C6A45C]">تخصيص متحفك</div>
              <h2 className="font-display text-3xl text-[#F3E9D2] mt-1">
                عاداتي اليومية
              </h2>
              <p className="text-sm text-[#A9A18C] mt-2 leading-relaxed">
                أضفتُ عادات مقترحة لأن قائمة عاداتك كانت فارغة. غيّري الاسم أو اللوحة، واحذفي أو أضيفي ما يناسبك.
              </p>
            </div>

            <div className="space-y-3">
              {state.habits.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2 border-b border-[#C6A45C]/18 pb-3"
                >
                  <input
                    type="text"
                    value={h.label}
                    maxLength={70}
                    aria-label="اسم العادة"
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateHabits(
                        state.habits.map((item) =>
                          item.id === h.id ? { ...item, label: val } : item
                        )
                      );
                    }}
                    onBlur={(e) => {
                      if (!e.target.value.trim()) {
                        onUpdateHabits(
                          state.habits.map((item) =>
                            item.id === h.id ? { ...item, label: 'عادة جديدة' } : item
                          )
                        );
                      }
                    }}
                    className="flex-1 min-w-[140px] px-3 py-2 bg-[#07110F]/75 border border-[#C6A45C]/30 text-sm text-[#F3E9D2]"
                  />
                  <select
                    value={h.art}
                    aria-label="لوحة العادة"
                    onChange={(e) => {
                      const art = e.target.value;
                      onUpdateHabits(
                        state.habits.map((item) =>
                          item.id === h.id ? { ...item, art } : item
                        )
                      );
                    }}
                    className="flex-1 sm:flex-none sm:w-48 px-3 py-2 bg-[#07110F]/75 border border-[#C6A45C]/30 text-sm text-[#F3E9D2]"
                  >
                    {ART.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label={`حذف عادة ${h.label}`}
                    onClick={() =>
                      onRequestConfirm({
                        title: 'حذف العادة',
                        message:
                          'حذف هذه العادة من المعرض؟ ستظل إنجازاتها السابقة محفوظة في سجل السنة.',
                        confirmLabel: 'حذف العادة',
                        onConfirm: () => {
                          onUpdateHabits(state.habits.filter((x) => x.id !== h.id));
                        },
                      })
                    }
                    className="gold-btn w-10 h-10 flex items-center justify-center border border-[#C6A45C]/30 text-[#D79092] hover:border-[#D79092] shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={addHabit} className="flex gap-2">
              <input
                type="text"
                value={newHabitLabel}
                onChange={(e) => setNewHabitLabel(e.target.value)}
                placeholder="اسم عادة جديدة"
                maxLength={70}
                required
                aria-label="اسم عادة جديدة"
                className="flex-1 min-w-0 px-3 py-2.5 bg-[#07110F]/75 border border-[#C6A45C]/35 text-sm text-[#F3E9D2] placeholder:text-[#A9A18C]/70"
              />
              <button
                type="submit"
                className="gold-btn inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#C6A45C] text-[#07110F] font-semibold text-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة</span>
              </button>
            </form>

            <div className="border-t border-[#C6A45C]/25 pt-4 space-y-3">
              <p className="text-xs sm:text-sm text-[#A9A18C] leading-relaxed">
                بياناتك تبقى في تخزين هذا المتصفح؛ لا تُزامَن تلقائيًا بين الأجهزة. احفظي نسخة احتياطية للاحتفاظ بسنتك.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => exportMuseumBackup(state)}
                  className="gold-btn inline-flex items-center gap-2 px-4 py-2 text-sm border border-[#C6A45C]/45 bg-[#0F1F1C] text-[#EBD59A] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>تنزيل نسخة احتياطية</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="gold-btn inline-flex items-center gap-2 px-4 py-2 text-sm border border-[#C6A45C]/45 bg-[#0F1F1C] text-[#EBD59A] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>استيراد نسخة</span>
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={handleImportFile}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="gold-btn w-full py-3 bg-[#C6A45C] text-[#07110F] font-semibold text-sm cursor-pointer"
            >
              تمّ التخصيص
            </button>
          </div>
        )}

        {modal.type === 'credits' && (
          <div className="space-y-4">
            <h2 className="font-display text-3xl text-[#F3E9D2]">مصادر اللوحات</h2>
            <p className="text-sm text-[#A9A18C] leading-relaxed">
              الأعمال الأصلية المختارة من الملكية العامة؛ الصور نسخ رقمية للعمل الفني. القاعات جولة افتراضية شخصية، وليست تذاكر أو مواعيد زيارة فعلية.
            </p>
            <ul className="space-y-3 pt-2 pr-4 list-disc text-sm">
              {ART.map((a) => (
                <li key={a.id} className="text-[#EBD59A]">
                  <a
                    href={a.source}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-[#F3E9D2]"
                  >
                    {a.title} — {a.artist}
                  </a>
                  <div className="text-xs text-[#A9A18C] mt-0.5">{a.credit}</div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  request: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null;
  onClose: () => void;
}

export function ConfirmDialog({ request, onClose }: ConfirmDialogProps) {
  if (!request) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040B09]/85"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="museum-panel-strong w-full max-w-md p-6 space-y-4 text-[#F3E9D2]"
      >
        <h3 className="font-display text-2xl text-[#EBD59A]">{request.title}</h3>
        <p className="text-sm text-[#A9A18C] leading-relaxed">{request.message}</p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="gold-btn px-4 py-2 text-sm border border-[#C6A45C]/35 text-[#A9A18C] hover:text-[#F3E9D2] cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => {
              request.onConfirm();
              onClose();
            }}
            className="gold-btn px-4 py-2 text-sm bg-[#4A1420] border border-[#C6A45C]/60 text-[#F3E9D2] cursor-pointer"
          >
            {request.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface EditGoalDialogProps {
  goal: { id: string; label: string } | null;
  onSave: (id: string, nextLabel: string) => void;
  onClose: () => void;
}

export function EditGoalDialog({ goal, onSave, onClose }: EditGoalDialogProps) {
  const [text, setText] = useState(goal?.label || '');
  useEffect(() => {
    setText(goal?.label || '');
  }, [goal]);

  if (!goal) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#040B09]/85"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const trimmed = text.trim();
          if (trimmed) onSave(goal.id, trimmed.slice(0, 160));
          onClose();
        }}
        className="museum-panel-strong w-full max-w-md p-6 space-y-4 text-[#F3E9D2]"
      >
        <h3 className="font-display text-2xl text-[#EBD59A]">تعديل الهدف</h3>
        <input
          type="text"
          value={text}
          maxLength={160}
          autoFocus
          onChange={(e) => setText(e.target.value)}
          className="w-full px-3 py-2.5 bg-[#07110F]/85 border border-[#C6A45C]/40 text-sm text-[#F3E9D2]"
        />
        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="gold-btn px-4 py-2 text-sm border border-[#C6A45C]/35 text-[#A9A18C] hover:text-[#F3E9D2] cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="gold-btn px-5 py-2 text-sm bg-[#C6A45C] text-[#07110F] font-semibold cursor-pointer"
          >
            حفظ
          </button>
        </div>
      </form>
    </div>
  );
}
