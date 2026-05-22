// components/TaskCard.jsx
import React, { useState } from 'react';
import ConfirmModal from './ConfirmModal';

const TaskCard = ({ task, onEdit, onDelete, onToggleComplete, isExpanded, onToggleExpand }) => {
  const [hovered, setHovered] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // ADD THIS LINE TO CONFIRM FILE IS LOADING
  console.log(`🔴 LOADING TaskCard for: ${task.title}, isExpanded=${isExpanded}`);


  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleDelete = () => {
    setShowDeleteModal(false);
    onDelete(task.id);
  };

  // Check if task has subtasks
  const hasSubtasks = task.subtasks && Array.isArray(task.subtasks) && task.subtasks.length > 0;

  return (
    <>
      <div
        className={`task-card ${task.completed ? 'completed' : ''} ${hovered ? 'hovered' : ''}`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        data-task-id={task.id}
      >
        <div className="task-card-header">
          <input
            type="checkbox"
            checked={task.completed === 1}
            onChange={() => onToggleComplete(task.id)}
            className="task-checkbox"
          />
          <h3 className={`task-title ${task.completed ? 'completed-text' : ''}`}>
            {task.title}
          </h3>
          <div className="task-actions">
            <button
              onClick={() => onEdit(task)}
              className="action-btn edit-btn"
              title="Edit Task"
            >
              ✏️
            </button>
            <button
              onClick={() => setShowDeleteModal(true)}
              className="action-btn delete-btn"
              title="Delete Task"
            >
              🗑️
            </button>
          </div>
        </div>

        {task.description && (
          <p className={`task-description ${task.completed ? 'completed-text' : ''}`}>
            {task.description}
          </p>
        )}

        {/* Subtasks Section */}
        {hasSubtasks && (
          <div className="task-subtasks-section">
            <button 
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log(`[TaskCard ${task.id}] Button clicked, calling onToggleExpand`);
                onToggleExpand(task.id);
              }}
              className="subtasks-toggle"
              type="button"
            >
              {isExpanded ? '▼' : '▶'} Subtasks ({task.subtasks.length})
            </button>
            
            {/* FORCE display with inline style */}
            <div 
              className="task-subtasks-list" 
              style={{ display: isExpanded ? 'block' : 'none' }}
            >
              {task.subtasks.map((subtask, index) => (
                <div key={`task-${task.id}-subtask-${index}`} className="task-subtask-item">
                  <span className="subtask-bullet">•</span>
                  <span className="subtask-text">
                    {typeof subtask === 'string' ? subtask : (subtask.title || 'Untitled')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="task-footer">
          <span className="task-date">
            Created: {formatDate(task.created_at)}
          </span>
          <span className={`task-status ${task.completed ? 'status-completed' : 'status-pending'}`}>
            {task.completed ? 'Completed' : 'Pending'}
          </span>
        </div>
      </div>

      <ConfirmModal
        isOpen={showDeleteModal}
        title="Delete Task?"
        message={`Are you sure you want to delete "${task.title}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteModal(false)}
      />
    </>
  );
};

export default TaskCard;