// components/TaskList.jsx
import React, { useState, useMemo, useRef, useEffect } from 'react';
import TaskCard from './TaskCard';

const TaskList = ({ tasks, onEditTask, onDeleteTask, onToggleComplete }) => {
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState(null);
  const searchRef = useRef(null);

  // Reset all filters every time this component mounts
  useEffect(() => {
    setFilter('all');
    setSortBy('newest');
    setSearchQuery('');
    setShowSuggestions(false);
    setExpandedTaskId(null);
  }, []);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Generate word suggestions from tasks
  const suggestions = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const query = searchQuery.toLowerCase();
    const words = new Set();

    tasks.forEach(task => {
      const titleWords = task.title.split(/\s+/);
      const descWords = (task.description || '').split(/\s+/);
      [...titleWords, ...descWords].forEach(word => {
        const cleaned = word.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
        if (cleaned && cleaned.startsWith(query) && cleaned !== query) {
          words.add(cleaned);
        }
      });

      if (task.title.toLowerCase().includes(query) && task.title.toLowerCase() !== query) {
        words.add(task.title);
      }
    });

    return Array.from(words).slice(0, 5);
  }, [searchQuery, tasks]);

  // Filter + Sort tasks
  const filteredAndSortedTasks = useMemo(() => {
    let filtered = tasks.filter(task => {
      const matchesFilter =
        filter === 'all' ? true :
        filter === 'completed' ? task.completed === 1 :
        task.completed === 0;

      const q = searchQuery.toLowerCase();
      const matchesSearch =
        task.title.toLowerCase().includes(q) ||
        (task.description && task.description.toLowerCase().includes(q));

      return matchesFilter && matchesSearch;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.created_at) - new Date(a.created_at);
      if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });
  }, [tasks, filter, sortBy, searchQuery]);

  const completedCount = tasks.filter(t => t.completed === 1).length;
  const pendingCount = tasks.filter(t => t.completed === 0).length;

  // Highlight matching text in suggestions
  const highlightMatch = (text) => {
    if (!searchQuery) return text;
    const idx = text.toLowerCase().indexOf(searchQuery.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <span className="suggestion-highlight">{text.slice(idx, idx + searchQuery.length)}</span>
        {text.slice(idx + searchQuery.length)}
      </>
    );
  };

  // Handle subtask toggle - CRITICAL: Pass taskId from the button click
  const handleToggleSubtasks = (taskId) => {
    console.log('[TaskList] Toggling taskId:', taskId, 'Current expanded:', expandedTaskId);
    setExpandedTaskId(prevId => {
      const newId = prevId === taskId ? null : taskId;
      console.log('[TaskList] New expanded taskId:', newId);
      return newId;
    });
  };

  return (
    <div className="task-list-container">
      <div className="task-list-header">
        <div className="page-title">
          <h1>My Tasks</h1>
          <div className="task-stats">
            <span className="stat-item"><strong>{tasks.length}</strong> Total</span>
            <span className="stat-item"><strong>{pendingCount}</strong> Pending</span>
            <span className="stat-item"><strong>{completedCount}</strong> Completed</span>
          </div>
        </div>

        <div className="task-controls-wrapper">
          {/* Search with Suggestions */}
          <div className="search-wrapper" ref={searchRef}>
            <input
              type="text"
              placeholder="🔍 Search tasks..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              className="search-input"
            />
            {showSuggestions && suggestions.length > 0 && searchQuery.trim() && (
              <div className="suggestions-list">
                {suggestions.map((s, i) => (
                  <div
                    key={i}
                    className="suggestion-item"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchQuery(s);
                      setShowSuggestions(false);
                    }}
                  >
                    <span className="suggestion-icon">🔎</span>
                    <span>{highlightMatch(s)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Filter & Sort */}
          <div className="task-controls">
            <div className="control-group">
              <label htmlFor="filter">Filter:</label>
              <select
                id="filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="control-select"
              >
                <option value="all">All Tasks</option>
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>

            <div className="control-group">
              <label htmlFor="sort">Sort:</label>
              <select
                id="sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="control-select"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="title">Title (A-Z)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {filteredAndSortedTasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📋</div>
          <h3>No tasks found</h3>
          <p>
            {searchQuery
              ? 'Try a different search term'
              : filter === 'all'
                ? 'Create your first task!'
                : `No ${filter} tasks.`}
          </p>
        </div>
      ) : (
        <div className="tasks-grid">
          {filteredAndSortedTasks.map(task => {
            const isThisTaskExpanded = expandedTaskId === task.id;
            console.log(`[Render] Task ${task.id} (${task.title}): isExpanded=${isThisTaskExpanded}`);
            
            return (
              <TaskCard
                key={task.id}
                task={task}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
                onToggleComplete={onToggleComplete}
                isExpanded={isThisTaskExpanded}
                onToggleExpand={handleToggleSubtasks}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TaskList;