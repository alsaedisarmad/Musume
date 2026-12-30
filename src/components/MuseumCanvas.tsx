import { forwardRef, memo, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { LightingMood, TabId } from '../data/museum';
import { createMuseumWorld, MuseumWorldController } from '../three/museumWorld';

interface MuseumCanvasProps {
  mood: LightingMood;
  tab: TabId;
  monthIndex: number;
  reducedMotion: boolean;
  onFallbackChange?: (isFallback: boolean) => void;
}

export interface MuseumCanvasHandle {
  setHallScroll: (progress: number) => void;
  setIntroLightLevel: (level: number) => void;
  setIntroDolly: (progress: number) => void;
  setLouvreWindowEl: (el: HTMLElement | null) => void;
  setReliefWindowEl: (el: HTMLElement | null) => void;
  setReliefTilt: (tx: number, ty: number) => void;
  triggerGoldBurst: () => void;
}

export const MuseumCanvas = memo(
  forwardRef<MuseumCanvasHandle, MuseumCanvasProps>(function MuseumCanvas(
    { mood, tab, monthIndex, reducedMotion, onFallbackChange },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<MuseumWorldController | null>(null);
    const [fallback, setFallback] = useState(false);

    useImperativeHandle(ref, () => ({
      setHallScroll: (progress) => controllerRef.current?.setHallScroll(progress),
      setIntroLightLevel: (level) => controllerRef.current?.setIntroLightLevel(level),
      setIntroDolly: (progress) => controllerRef.current?.setIntroDolly(progress),
      setLouvreWindowEl: (el) => controllerRef.current?.setLouvreWindowEl(el),
      setReliefWindowEl: (el) => controllerRef.current?.setReliefWindowEl(el),
      setReliefTilt: (tx, ty) => controllerRef.current?.setReliefTilt(tx, ty),
      triggerGoldBurst: () => controllerRef.current?.triggerGoldBurst(),
    }));

    useEffect(() => {
      const el = mountRef.current;
      if (!el) return;
      const triggerFallback = () => {
        setFallback(true);
        onFallbackChange?.(true);
      };
      const world = createMuseumWorld(el, {
        initialMood: mood,
        initialTab: tab,
        initialMonth: monthIndex,
        reducedMotion,
        onContextLost: triggerFallback,
        onFallback: triggerFallback,
      });
      controllerRef.current = world;
      return () => {
        world?.dispose();
        controllerRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
      controllerRef.current?.setMood(mood);
    }, [mood]);

    useEffect(() => {
      controllerRef.current?.setTab(tab);
    }, [tab]);

    useEffect(() => {
      controllerRef.current?.setMonthIndex(monthIndex);
    }, [monthIndex]);

    return (
      <>
        <div
          ref={mountRef}
          aria-hidden="true"
          className="fixed inset-0 z-0 pointer-events-none"
          style={{
            background: fallback
              ? 'radial-gradient(ellipse at 50% 24%, #1A322C 0%, #0A1815 48%, #07110F 100%)'
              : '#07110F',
          }}
        />
        <div aria-hidden="true" className="museum-grain" />
      </>
    );
  })
);
