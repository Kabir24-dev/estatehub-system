import { mediaUrl } from '../utils/media';

interface Props {
  name: string;
  url?: string | null;
  size?: number;
}

export default function Avatar({ name, url, size = 36 }: Props) {
  const src = mediaUrl(url);
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?';

  return src ? (
    <img className="avatar" src={src} alt={name} style={{ width: size, height: size }} />
  ) : (
    <span
      className="avatar avatar-fallback"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.4) }}
      aria-label={name}
    >
      {initials}
    </span>
  );
}