'use client';

import { useState, useEffect, useCallback } from 'react';
import { Todo } from '@/types';
import { getSupabaseClient } from '@/lib/supabase';
import TodoItem from '@/components/TodoItem';

type FilterType = 'all' | 'active' | 'completed';

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

export default function TodoList() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [filter, setFilter] = useState<FilterType>('all');
  const [supabaseAvailable, setSupabaseAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const supabase = getSupabaseClient();

  const loadTodos = useCallback(async () => {
    if (supabase) {
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setSupabaseAvailable(true);
        setTodos(
          data.map((row: { id: string; text: string; completed: boolean; created_at: string }) => ({
            id: row.id,
            text: row.text,
            completed: row.completed,
            createdAt: row.created_at,
          }))
        );
        setIsLoading(false);
        return;
      }
    }

    // Fallback to localStorage
    setSupabaseAvailable(false);
    try {
      const stored = localStorage.getItem('todos');
      if (stored) {
        setTodos(JSON.parse(stored));
      }
    } catch (_e) {
      // ignore
    }
    setIsLoading(false);
  }, [supabase]);

  useEffect(() => {
    loadTodos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist to localStorage when supabase is not available
  useEffect(() => {
    if (!isLoading && !supabaseAvailable) {
      try {
        localStorage.setItem('todos', JSON.stringify(todos));
      } catch (_e) {
        // ignore
      }
    }
  }, [todos, supabaseAvailable, isLoading]);

  async function addTodo() {
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    const newTodo: Todo = {
      id: generateId(),
      text: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
    };

    if (supabaseAvailable && supabase) {
      const { error } = await supabase.from('todos').insert({
        id: newTodo.id,
        text: newTodo.text,
        completed: newTodo.completed,
        created_at: newTodo.createdAt,
      });
      if (!error) {
        setTodos((prev) => [newTodo, ...prev]);
        setInputValue('');
      }
    } else {
      setTodos((prev) => [newTodo, ...prev]);
      setInputValue('');
    }
  }

  async function toggleTodo(id: string) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;

    const newCompleted = !todo.completed;

    if (supabaseAvailable && supabase) {
      const { error } = await supabase
        .from('todos')
        .update({ completed: newCompleted })
        .eq('id', id);
      if (!error) {
        setTodos((prev) =>
          prev.map((t) => (t.id === id ? { ...t, completed: newCompleted } : t))
        );
      }
    } else {
      setTodos((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: newCompleted } : t))
      );
    }
  }

  async function deleteTodo(id: string) {
    if (supabaseAvailable && supabase) {
      const { error } = await supabase.from('todos').delete().eq('id', id);
      if (!error) {
        setTodos((prev) => prev.filter((t) => t.id !== id));
      }
    } else {
      setTodos((prev) => prev.filter((t) => t.id !== id));
    }
  }

  async function clearCompleted() {
    const completedIds = todos.filter((t) => t.completed).map((t) => t.id);
    if (completedIds.length === 0) return;

    if (supabaseAvailable && supabase) {
      const { error } = await supabase.from('todos').delete().in('id', completedIds);
      if (!error) {
        setTodos((prev) => prev.filter((t) => !t.completed));
      }
    } else {
      setTodos((prev) => prev.filter((t) => !t.completed));
    }
  }

  const filteredTodos = todos.filter((todo) => {
    if (filter === 'active') return !todo.completed;
    if (filter === 'completed') return todo.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.filter((t) => t.completed).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Input */}
      <form
        onSubmit={(e: React.FormEvent<HTMLFormElement>) => {
          e.preventDefault();
          addTodo();
        }}
        className="flex gap-3"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value)}
          placeholder="What needs to be done?"
          className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-base text-gray-800 placeholder-gray-400 shadow-sm transition-all focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        <button
          type="submit"
          disabled={!inputValue.trim()}
          className="rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-white shadow-sm transition-all hover:bg-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add
        </button>
      </form>

      {/* Filters */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 rounded-lg bg-gray-100 p-1">
          {(['all', 'active', 'completed'] as FilterType[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-all ${
                filter === f
                  ? 'bg-white text-gray-800 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <span className="text-sm text-gray-500">
          {activeCount} item{activeCount !== 1 ? 's' : ''} left
        </span>
      </div>

      {/* Todo list */}
      {filteredTodos.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 py-12 text-center">
          <div className="text-4xl">📝</div>
          <p className="mt-2 text-gray-500">
            {filter === 'all'
              ? 'No todos yet. Add one above!'
              : filter === 'active'
                ? 'No active todos.'
                : 'No completed todos.'}
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {filteredTodos.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={toggleTodo}
              onDelete={deleteTodo}
            />
          ))}
        </ul>
      )}

      {/* Footer */}
      {completedCount > 0 && (
        <div className="flex justify-end">
          <button
            onClick={clearCompleted}
            className="rounded-lg px-3 py-1.5 text-sm text-gray-500 transition-colors hover:bg-red-50 hover:text-red-500"
          >
            Clear completed ({completedCount})
          </button>
        </div>
      )}

      {/* Supabase status */}
      <div className="text-center">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
            supabaseAvailable
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-700'
          }`}
        >
          <span
            className={`inline-block h-1.5 w-1.5 rounded-full ${
              supabaseAvailable ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          {supabaseAvailable ? 'Synced with Supabase' : 'Using local storage'}
        </span>
      </div>
    </div>
  );
}
