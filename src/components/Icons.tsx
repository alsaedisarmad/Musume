import { resolveHabitIconKey } from '../data/museum';

/**
 * Crisp HD-2D pixel-art SVG icons (16x16 grid with shapeRendering="crispEdges").
 * Arabic text stays completely smooth & unpixelated; only icons carry pixel craftsmanship.
 */
export function HabitIcon({
  icon,
  id,
  className = 'w-5 h-5',
}: {
  icon?: string;
  id?: string;
  className?: string;
}) {
  const key = resolveHabitIconKey(icon, id);
  switch (key) {
    case 'book':
      return (
        <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="2" y="3" width="5" height="10" />
          <rect x="9" y="3" width="5" height="10" />
          <rect x="7" y="4" width="2" height="10" opacity="0.65" />
          <rect x="3" y="5" width="3" height="1" fill="#2D0B13" />
          <rect x="10" y="5" width="3" height="1" fill="#2D0B13" />
          <rect x="3" y="7" width="3" height="1" fill="#2D0B13" />
          <rect x="10" y="7" width="3" height="1" fill="#2D0B13" />
        </svg>
      );
    case 'drop':
      return (
        <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="7" y="2" width="2" height="2" />
          <rect x="6" y="4" width="4" height="2" />
          <rect x="5" y="6" width="6" height="3" />
          <rect x="4" y="8" width="8" height="3" />
          <rect x="5" y="11" width="6" height="2" />
          <rect x="6" y="13" width="4" height="1" />
          <rect x="6" y="8" width="2" height="2" fill="#FFF4D0" opacity="0.7" />
        </svg>
      );
    case 'pen':
      return (
        <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="11" y="2" width="3" height="2" />
          <rect x="9" y="4" width="3" height="2" />
          <rect x="7" y="6" width="3" height="2" />
          <rect x="5" y="8" width="3" height="2" />
          <rect x="3" y="10" width="3" height="2" />
          <rect x="2" y="12" width="2" height="2" />
          <rect x="5" y="13" width="8" height="1" opacity="0.6" />
        </svg>
      );
    case 'palette':
      return (
        <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="4" y="3" width="8" height="2" />
          <rect x="2" y="5" width="12" height="5" />
          <rect x="3" y="10" width="6" height="3" />
          <rect x="9" y="10" width="4" height="2" />
          <rect x="4" y="6" width="2" height="2" fill="#B83549" />
          <rect x="7" y="5" width="2" height="2" fill="#4A90A4" />
          <rect x="10" y="6" width="2" height="2" fill="#EBD59A" />
          <rect x="4" y="9" width="2" height="2" fill="#2D0B13" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="7" y="2" width="2" height="4" />
          <rect x="7" y="10" width="2" height="4" />
          <rect x="2" y="7" width="4" height="2" />
          <rect x="10" y="7" width="4" height="2" />
          <rect x="6" y="6" width="4" height="4" />
          <rect x="7" y="7" width="2" height="2" fill="#FFF8DC" />
        </svg>
      );
  }
}

export function MuseumOrnament({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="7" y="1" width="2" height="3" />
      <rect x="7" y="12" width="2" height="3" />
      <rect x="1" y="7" width="3" height="2" />
      <rect x="12" y="7" width="3" height="2" />
      <rect x="5" y="5" width="6" height="6" opacity="0.5" />
      <rect x="6" y="6" width="4" height="4" />
    </svg>
  );
}
