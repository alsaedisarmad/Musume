import {
  BookOpen,
  Droplets,
  Feather,
  Palette,
  Sparkles,
} from 'lucide-react';
import { resolveHabitIconKey } from '../data/museum';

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
      return <BookOpen className={className} strokeWidth={1.5} />;
    case 'drop':
      return <Droplets className={className} strokeWidth={1.5} />;
    case 'pen':
      return <Feather className={className} strokeWidth={1.5} />;
    case 'palette':
      return <Palette className={className} strokeWidth={1.5} />;
    default:
      return <Sparkles className={className} strokeWidth={1.5} />;
  }
}

export function MuseumOrnament({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4L12 2Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}
