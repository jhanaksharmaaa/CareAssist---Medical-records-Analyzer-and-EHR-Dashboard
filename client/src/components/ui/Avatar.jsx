export default function Avatar({ name = '', size = 42, style, className = '' }) {
  const initials = (name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');
  return (
    <div className={`avatar ${className}`} style={{ width: size, height: size, fontSize: size * 0.38, ...style }} aria-hidden="true">
      {initials}
    </div>
  );
}
