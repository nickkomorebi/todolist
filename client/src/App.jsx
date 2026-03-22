import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';

import { useTodos } from './hooks/useTodos';
import TodoColumn from './components/TodoColumn';
import AddTodoInput from './components/AddTodoInput';
import CompletedList from './components/CompletedList';
import TodoItemGhost from './components/TodoItem';

const PRIORITIES = ['urgent', 'normal', 'low'];

export default function App() {
  const [activeTab, setActiveTab] = useState('current');
  const [activeDragId, setActiveDragId] = useState(null);

  const {
    displayItems,
    completedItems,
    createTodo,
    cyclePriority,
    completeItem,
    reorderItem,
    deleteItem,
    updateTitle,
  } = useTodos();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    })
  );

  // Group items by their SERVER priority (not displayPriority) — keeps items in old column during grace period
  const columns = {
    urgent: displayItems
      .filter(i => i.priority === 'urgent')
      .sort((a, b) => a.display_order - b.display_order),
    normal: displayItems
      .filter(i => i.priority === 'normal')
      .sort((a, b) => a.display_order - b.display_order),
    low: displayItems
      .filter(i => i.priority === 'low')
      .sort((a, b) => a.display_order - b.display_order),
  };

  const activeDragItem = activeDragId
    ? displayItems.find(i => String(i.id) === activeDragId)
    : null;

  function handleDragStart(event) {
    setActiveDragId(String(event.active.id));
  }

  function handleDragEnd(event) {
    setActiveDragId(null);
    const { active, over } = event;
    if (!active || !over || active.id === over.id) return;

    const draggedItem = displayItems.find(i => String(i.id) === String(active.id));
    if (!draggedItem) return;

    // Determine what we dropped over — another item or a column droppable
    let overItem = displayItems.find(i => String(i.id) === String(over.id));

    // If dropped over column droppable (not an item), place at bottom of that column
    if (!overItem) {
      // over.id is like "column-urgent" — extract priority
      const overPriority = String(over.id).replace('column-', '');
      if (!PRIORITIES.includes(overPriority)) return;
      // Only allow same-column drops
      if (draggedItem.priority !== overPriority) return;

      const col = columns[overPriority];
      const maxOrder = col.length > 0 ? col[col.length - 1].display_order : 0;
      reorderItem(draggedItem.id, maxOrder + 1);
      return;
    }

    // Prevent cross-column drags
    if (draggedItem.priority !== overItem.priority) return;

    const col = columns[draggedItem.priority];
    const dragIndex = col.findIndex(i => i.id === draggedItem.id);
    const overIndex = col.findIndex(i => i.id === overItem.id);
    if (dragIndex === -1 || overIndex === -1) return;

    // Compute fractional display_order
    const reordered = arrayMove(col, dragIndex, overIndex);
    const newIndex = reordered.findIndex(i => i.id === draggedItem.id);

    const prev = reordered[newIndex - 1];
    const next = reordered[newIndex + 1];

    let newOrder;
    if (!prev && !next) {
      newOrder = 1;
    } else if (!prev) {
      newOrder = next.display_order - 1;
    } else if (!next) {
      newOrder = prev.display_order + 1;
    } else {
      newOrder = (prev.display_order + next.display_order) / 2;
    }

    reorderItem(draggedItem.id, newOrder);
  }

  function handleDragCancel() {
    setActiveDragId(null);
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <h1 className="app-title">To-Do List</h1>
        <nav className="tabs">
          <button
            className={`tab ${activeTab === 'current' ? 'tab--active' : ''}`}
            onClick={() => setActiveTab('current')}
          >
            Current
            <span className="tab-badge">{displayItems.length}</span>
          </button>
          <button
            className={`tab ${activeTab === 'completed' ? 'tab--active' : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            Completed
            <span className="tab-badge">{completedItems.length}</span>
          </button>
        </nav>
      </header>

      {/* Current Tab */}
      {activeTab === 'current' && (
        <main className="current-tab">
          <AddTodoInput onCreate={createTodo} />

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
          >
            <div className="columns-container">
              {PRIORITIES.map(priority => (
                <TodoColumn
                  key={priority}
                  priority={priority}
                  items={columns[priority]}
                  onCyclePriority={cyclePriority}
                  onComplete={completeItem}
                  onDelete={deleteItem}
                  onUpdateTitle={updateTitle}
                />
              ))}
            </div>

            <DragOverlay dropAnimation={null}>
              {activeDragItem ? (
                <div className={`todo-item todo-item--${activeDragItem.priority} todo-item--overlay`}>
                  <div className="drag-handle">
                    <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor">
                      <circle cx="3" cy="2" r="1.5" />
                      <circle cx="7" cy="2" r="1.5" />
                      <circle cx="3" cy="8" r="1.5" />
                      <circle cx="7" cy="8" r="1.5" />
                      <circle cx="3" cy="14" r="1.5" />
                      <circle cx="7" cy="14" r="1.5" />
                    </svg>
                  </div>
                  <span className="todo-title-text">{activeDragItem.title}</span>
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </main>
      )}

      {/* Completed Tab */}
      {activeTab === 'completed' && (
        <main className="completed-tab">
          <h2 className="completed-tab-heading">Completed Items</h2>
          <CompletedList items={completedItems} />
        </main>
      )}
    </div>
  );
}
