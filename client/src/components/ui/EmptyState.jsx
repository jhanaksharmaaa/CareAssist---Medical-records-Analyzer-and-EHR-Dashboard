import Button from './Button.jsx';

export default function EmptyState({
  icon: Icon,
  title = 'Nothing here yet',
  message = 'There is nothing to show here right now.',
  action,
  actionLabel,
  small = false,
}) {
  return (
    <div className={`empty ${small ? 'small' : ''}`}>
      <div className="empty-art">{Icon && <Icon aria-hidden="true" />}</div>
      <h4>{title}</h4>
      <p>{message}</p>
      {action && (
        <Button variant="primary" onClick={action}>
          {actionLabel || 'Get started'}
        </Button>
      )}
    </div>
  );
}
