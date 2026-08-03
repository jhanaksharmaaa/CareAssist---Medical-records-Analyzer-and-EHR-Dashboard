export default function Badge({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span className={`badge badge-${tone} ${className}`}>
      {Icon && <Icon aria-hidden="true" />}
      {children}
    </span>
  );
}
