const PRIORITY_LABELS = { urgent: 'Urgent', normal: 'Normal', low: 'Low Priority' };

function formatDate(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function CompletedList({ items }) {
  if (items.length === 0) {
    return (
      <div className="completed-empty">
        <p>No completed items yet.</p>
        <p className="completed-empty-sub">Complete a to-do item and it will appear here.</p>
      </div>
    );
  }

  return (
    <div className="completed-list">
      {items.map(item => (
        <div
          key={item.id}
          className={`completed-item completed-item--${item.priority}`}
        >
          <div className="completed-item-main">
            <span className="completed-checkmark">✓</span>
            <span className="completed-title">{item.title}</span>
          </div>
          <div className="completed-item-meta">
            <span className={`priority-badge priority-badge--${item.priority} priority-badge--small`}>
              {PRIORITY_LABELS[item.priority]}
            </span>
            <span className="completed-date">{formatDate(item.completed_at)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
