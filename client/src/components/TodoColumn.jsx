import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDroppable } from '@dnd-kit/core';
import TodoItem from './TodoItem';

const COLUMN_CONFIG = {
  urgent: { label: 'Urgent', emoji: '🔴' },
  normal: { label: 'Normal', emoji: '🔵' },
  low:    { label: 'Low Priority', emoji: '⚪' },
};

export default function TodoColumn({ priority, items, onCyclePriority, onComplete, onDelete, onUpdateTitle }) {
  const { label, emoji } = COLUMN_CONFIG[priority];
  const itemIds = items.map(i => String(i.id));

  const { setNodeRef } = useDroppable({ id: `column-${priority}` });

  return (
    <div className={`column column--${priority}`}>
      <div className="column-header">
        <span className="column-emoji">{emoji}</span>
        <h2 className="column-title">{label}</h2>
        <span className="column-count">{items.length}</span>
      </div>

      <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="column-items">
          {items.length === 0 ? (
            <div className="column-empty">No items</div>
          ) : (
            items.map(item => (
              <TodoItem
                key={item.id}
                item={item}
                onCyclePriority={onCyclePriority}
                onComplete={onComplete}
                onDelete={onDelete}
                onUpdateTitle={onUpdateTitle}
              />
            ))
          )}
        </div>
      </SortableContext>
    </div>
  );
}
