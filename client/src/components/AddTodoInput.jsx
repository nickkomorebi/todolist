import { useState } from 'react';

export default function AddTodoInput({ onCreate }) {
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);

  const submit = () => {
    if (value.trim()) {
      onCreate(value.trim());
      setValue('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
    if (e.key === 'Escape') {
      setValue('');
      e.target.blur();
    }
  };

  return (
    <div className={`add-todo-row ${focused ? 'add-todo-row--focused' : ''}`}>
      <span className="add-todo-icon">+</span>
      <input
        type="text"
        className="add-todo-input"
        placeholder="Add a new to-do item… (defaults to Normal)"
        value={value}
        onChange={e => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); submit(); }}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
