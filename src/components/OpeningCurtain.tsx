import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface OpeningCurtainProps {
  onProgressLights: (v: number) => void;
  onProgressDolly: (v: number) => void;
  onComplete: () => void;
}

/**
 * 4-second skippable cinematic museum opening sequence (runs once per session).
 * Splits Arabic copy strictly by words — never individual letters!
 */
export function OpeningCurtain({
  onProgressLights,
  onProgressDolly,
  onComplete,
}: OpeningCurtainProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const wordsRef = useRef<HTMLSpanElement[]>([]);
  const subRef = useRef<HTMLParagraphElement | null>(null);
  const ruleRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const callbacksRef = useRef({ onProgressLights, onProgressDolly, onComplete });
  callbacksRef.current = { onProgressLights, onProgressDolly, onComplete };

  const finish = () => {
    tlRef.current?.kill();
    callbacksRef.current.onProgressLights(1);
    callbacksRef.current.onProgressDolly(1);
    callbacksRef.current.onComplete();
  };

  useEffect(() => {
    const state = { lights: 0, dolly: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        callbacksRef.current.onProgressLights(1);
        callbacksRef.current.onProgressDolly(1);
        callbacksRef.current.onComplete();
      },
    });
    tlRef.current = tl;

    // 1. Lights rise softly in the museum hall
    tl.to(
      state,
      {
        lights: 1,
        duration: 1.9,
        ease: 'power2.inOut',
        onUpdate: () => callbacksRef.current.onProgressLights(state.lights),
      },
      0.15
    );

    // 2. Smooth dolly into the Louvre courtyard & featured painting
    tl.to(
      state,
      {
        dolly: 1,
        duration: 3.1,
        ease: 'power3.inOut',
        onUpdate: () => callbacksRef.current.onProgressDolly(state.dolly),
      },
      0.2
    );

    // 3. Arabic word-by-word title reveal (never splitting letters!)
    tl.fromTo(
      wordsRef.current.filter(Boolean),
      { opacity: 0, y: 18 },
      {
        opacity: 1,
        y: 0,
        duration: 0.75,
        stagger: 0.18,
        ease: 'power3.out',
      },
      0.65
    );

    if (ruleRef.current) {
      tl.fromTo(
        ruleRef.current,
        { scaleX: 0 },
        { scaleX: 1, duration: 0.85, ease: 'power2.out' },
        1.15
      );
    }

    if (subRef.current) {
      tl.fromTo(
        subRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' },
        1.55
      );
    }

    // 4. Dissolve curtain smoothly into the live 2.5D museum
    if (overlayRef.current) {
      tl.to(
        overlayRef.current,
        { opacity: 0, duration: 0.9, ease: 'power2.inOut' },
        3.1
      );
    }

    return () => {
      tl.kill();
    };
  }, []);

  const titleWords = ['متحف', 'ساره', '٢٠٢٧'];

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-label="افتتاح متحف ساره ٢٠٢٧"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center bg-[#07110F]/88"
    >
      <div className="max-w-lg flex flex-col items-center">
        <span className="text-xs tracking-wide text-[#C6A45C] mb-4">
          متحفك الشخصي · باريس ٢٠٢٧
        </span>
        <h1 className="font-display text-5xl sm:text-6xl text-[#F3E9D2] flex items-center justify-center gap-4 leading-tight">
          {titleWords.map((word, idx) => (
            <span
              key={word}
              ref={(el) => {
                if (el) wordsRef.current[idx] = el;
              }}
              className={idx === 2 ? 'text-[#EBD59A]' : ''}
            >
              {word}
            </span>
          ))}
        </h1>
        <div
          ref={ruleRef}
          className="h-px w-48 bg-gradient-to-l from-transparent via-[#C6A45C] to-transparent my-6 origin-center"
        />
        <p ref={subRef} className="text-sm sm:text-base text-[#A9A18C] leading-relaxed">
          كل يوم لوحة جديدة في متحف حياتك.
        </p>
      </div>

      <button
        type="button"
        onClick={finish}
        className="gold-btn fixed bottom-8 left-1/2 -translate-x-1/2 px-6 py-2.5 text-xs sm:text-sm text-[#EBD59A] border border-[#C6A45C]/45 bg-[#0F1F1C]/85 cursor-pointer whitespace-nowrap"
      >
        تخطي الافتتاحية
      </button>
    </div>
  );
}
