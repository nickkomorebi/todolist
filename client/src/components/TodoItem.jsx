import { useState, useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const PRIORITY_LABELS = { urgent: 'Urgent', normal: 'Normal', low: 'Low' };
const PRIORITY_NEXT = { urgent: 'normal', normal: 'low', low: 'urgent' };

export default function TodoItem({ item, onCyclePriority, onComplete, onDelete, onUpdateTitle }) {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(item.title);
  const inputRef = useRef(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: String(item.id),
    disabled: item.isPendingComplete,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 999 : undefined,
  };

  const startEditing = () => {
    if (item.isPendingComplete) return;
    setEditValue(item.title);
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const finishEditing = () => {
    setEditing(false);
    if (editValue.trim() && editValue.trim() !== item.title) {
      onUpdateTitle(item.id, editValue.trim());
    } else {
      setEditValue(item.title);
    }
  };

  const handleEditKeyDown = (e) => {
    if (e.key === 'Enter') { e.preventDefault(); finishEditing(); }
    if (e.key === 'Escape') { setEditValue(item.title); setEditing(false); }
  };

  const classNames = [
    'todo-item',
    `todo-item--${item.priority}`,
    item.isPendingComplete && 'todo-item--completing',
    item.isPendingPriorityChange && 'todo-item--priority-changing',
    isDragging && 'todo-item--dragging',
  ].filter(Boolean).join(' ');

  return (
    <div ref={setNodeRef} style={style} className={classNames}>
      {/* Drag handle */}
      <div
        className="drag-handle"
        {...attributes}
        {...listeners}
        title="Drag to reorder"
      >
        <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor">
          <circle cx="3" cy="2" r="1.5" />
          <circle cx="7" cy="2" r="1.5" />
          <circle cx="3" cy="8" r="1.5" />
          <circle cx="7" cy="8" r="1.5" />
          <circle cx="3" cy="14" r="1.5" />
          <circle cx="7" cy="14" r="1.5" />
        </svg>
      </div>

      {/* Complete button */}
      <button
        className={`complete-btn ${item.isPendingComplete ? 'complete-btn--active' : ''}`}
        onClick={() => !item.isPendingComplete && onComplete(item.id)}
        title={item.isPendingComplete ? 'Completing…' : 'Mark complete'}
        aria-label="Complete"
      >
        {item.isPendingComplete ? (
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <path d="M2 7l3.5 3.5L12 3" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <span />
        )}
      </button>

      {/* Title */}
      <div className="todo-title" onDoubleClick={startEditing}>
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            className="todo-title-input"
            value={editValue}
            onChange={e => setEditValue(e.target.value)}
            onBlur={finishEditing}
            onKeyDown={handleEditKeyDown}
          />
        ) : (
          <span className={item.isPendingComplete ? 'todo-title-text--completing' : 'todo-title-text'}>
            {item.title}
          </span>
        )}
      </div>

      {/* Priority badge */}
      <button
        className={`priority-badge priority-badge--${item.displayPriority}`}
        onClick={() => !item.isPendingComplete && onCyclePriority(item.id)}
        title={`Priority: ${PRIORITY_LABELS[item.displayPriority]} — click to cycle`}
      >
        {PRIORITY_LABELS[item.displayPriority]}
        {item.isPendingPriorityChange && (
          <span className="priority-badge__arrow"> →{PRIORITY_LABELS[item.displayPriority]}</span>
        )}
      </button>

      {/* Delete button */}
      <button
        className="delete-btn"
        onClick={() => onDelete(item.id)}
        title="Delete"
        aria-label="Delete"
      >
        ×
      </button>
    </div>
  );
}
