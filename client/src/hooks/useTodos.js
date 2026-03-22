import { useState, useEffect, useMemo, useCallback, useRef } from 'react';

const api = {
  getActive: () => fetch('/api/todos').then(r => r.json()),
  getCompleted: () => fetch('/api/todos/completed').then(r => r.json()),
  create: (data) =>
    fetch('/api/todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
  patch: (id, data) =>
    fetch(`/api/todos/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).then(r => r.json()),
  delete: (id) => fetch(`/api/todos/${id}`, { method: 'DELETE' }).then(r => r.json()),
};

const PRIORITY_CYCLE = { urgent: 'normal', normal: 'low', low: 'urgent' };
const GRACE_MS = 5000;

export function useTodos() {
  const [items, setItems] = useState([]);
  const [completedItems, setCompletedItems] = useState([]);
  const [pendingPriority, setPendingPriority] = useState({});
  const [pendingComplete, setPendingComplete] = useState({});

  // Keep refs to pendingPriority/pendingComplete so timer callbacks can read current state
  const pendingPriorityRef = useRef(pendingPriority);
  const pendingCompleteRef = useRef(pendingComplete);
  useEffect(() => { pendingPriorityRef.current = pendingPriority; }, [pendingPriority]);
  useEffect(() => { pendingCompleteRef.current = pendingComplete; }, [pendingComplete]);

  // Load initial data
  useEffect(() => {
    Promise.all([api.getActive(), api.getCompleted()]).then(([active, completed]) => {
      setItems(active);
      setCompletedItems(completed);
    });
  }, []);

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      Object.values(pendingPriorityRef.current).forEach(p => clearTimeout(p.timerId));
      Object.values(pendingCompleteRef.current).forEach(timerId => clearTimeout(timerId));
    };
  }, []);

  // displayItems: annotate items with grace-period info
  const displayItems = useMemo(() => {
    return items.map(item => ({
      ...item,
      displayPriority: pendingPriority[item.id]?.newPriority ?? item.priority,
      isPendingComplete: !!pendingComplete[item.id],
      isPendingPriorityChange: !!pendingPriority[item.id],
    }));
  }, [items, pendingPriority, pendingComplete]);

  const createTodo = useCallback(async (title, priority = 'normal') => {
    if (!title.trim()) return;
    const newItem = await api.create({ title: title.trim(), priority });
    setItems(prev => [...prev, newItem]);
    return newItem;
  }, []);

  const cyclePriority = useCallback((id) => {
    setItems(prevItems => {
      const item = prevItems.find(i => i.id === id);
      if (!item) return prevItems;

      const currentDisplay = pendingPriorityRef.current[id]?.newPriority ?? item.priority;
      const newPriority = PRIORITY_CYCLE[currentDisplay];

      // Clear existing timer if any
      if (pendingPriorityRef.current[id]) {
        clearTimeout(pendingPriorityRef.current[id].timerId);
      }

      const timerId = setTimeout(async () => {
        // Grace period over — move item to bottom of new priority column
        // Get max display_order in the target column
        setItems(prev => {
          const maxOrder = prev
            .filter(i => i.id !== id && i.priority === newPriority)
            .reduce((max, i) => Math.max(max, i.display_order), 0);
          const newOrder = maxOrder + 1;

          // Fire the PATCH (async, outside the setState)
          api.patch(id, { priority: newPriority, display_order: newOrder });

          return prev.map(i =>
            i.id === id ? { ...i, priority: newPriority, display_order: newOrder } : i
          );
        });

        setPendingPriority(prev => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      }, GRACE_MS);

      setPendingPriority(prev => ({
        ...prev,
        [id]: { newPriority, timerId },
      }));

      return prevItems; // items state doesn't change yet
    });
  }, []);

  const completeItem = useCallback((id) => {
    // If there's a pending priority change, cancel it
    if (pendingPriorityRef.current[id]) {
      clearTimeout(pendingPriorityRef.current[id].timerId);
      setPendingPriority(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }

    // If already pending complete, ignore
    if (pendingCompleteRef.current[id]) return;

    const timerId = setTimeout(async () => {
      const completedAt = new Date().toISOString();

      // Get the item's display priority (may have been changed before completing)
      const currentItem = pendingPriorityRef.current[id]; // may be null after cancel above
      const updated = await api.patch(id, { completed_at: completedAt });

      setItems(prev => prev.filter(i => i.id !== id));
      setCompletedItems(prev => [updated, ...prev]);
      setPendingComplete(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, GRACE_MS);

    setPendingComplete(prev => ({ ...prev, [id]: timerId }));
  }, []);

  const uncompleteItem = useCallback((id) => {
    // Cancel completion grace period
    if (pendingCompleteRef.current[id]) {
      clearTimeout(pendingCompleteRef.current[id]);
      setPendingComplete(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }, []);

  const reorderItem = useCallback((id, newDisplayOrder) => {
    // Optimistic update
    setItems(prev =>
      prev.map(i => i.id === id ? { ...i, display_order: newDisplayOrder } : i)
    );
    api.patch(id, { display_order: newDisplayOrder });
  }, []);

  const deleteItem = useCallback(async (id) => {
    // Clear any pending timers
    if (pendingPriorityRef.current[id]) {
      clearTimeout(pendingPriorityRef.current[id].timerId);
      setPendingPriority(prev => { const n = { ...prev }; delete n[id]; return n; });
    }
    if (pendingCompleteRef.current[id]) {
      clearTimeout(pendingCompleteRef.current[id]);
      setPendingComplete(prev => { const n = { ...prev }; delete n[id]; return n; });
    }
    await api.delete(id);
    setItems(prev => prev.filter(i => i.id !== id));
  }, []);

  const updateTitle = useCallback(async (id, title) => {
    if (!title.trim()) return;
    const updated = await api.patch(id, { title: title.trim() });
    setItems(prev => prev.map(i => i.id === id ? { ...i, title: updated.title } : i));
  }, []);

  return {
    displayItems,
    completedItems,
    createTodo,
    cyclePriority,
    completeItem,
    uncompleteItem,
    reorderItem,
    deleteItem,
    updateTitle,
  };
}
