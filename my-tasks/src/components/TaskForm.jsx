// components/TaskForm.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';

const TaskForm = ({ onSubmit, editingTask, onCancel }) => {
  const [formData, setFormData] = useState({ title: '', description: '' });
  const [subtasks, setSubtasks] = useState([]);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isAILoading, setIsAILoading] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiSuggestions, setAISuggestions] = useState([]);
  const [selectedSuggestions, setSelectedSuggestions] = useState([]);
  const [customSubtask, setCustomSubtask] = useState('');
  
  const recognitionRef = useRef(null);

  useEffect(() => {
    if (editingTask) {
      setFormData({
        title: editingTask.title || '',
        description: editingTask.description || ''
      });
      // Load existing subtasks when editing
      if (editingTask.subtasks && editingTask.subtasks.length > 0) {
        setSubtasks(editingTask.subtasks.map(st => ({
          title: st.title || st,
          completed: st.completed || false
        })));
      } else {
        setSubtasks([]);
      }
    } else {
      setFormData({ title: '', description: '' });
      setSubtasks([]);
    }
  }, [editingTask]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setFormData(prev => ({
          ...prev,
          title: prev.title ? prev.title + ' ' + transcript : transcript
        }));
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        
        if (event.error === 'not-allowed') {
          alert('Microphone access denied. Please enable it in browser settings.');
        } else if (event.error === 'network') {
          alert('Network error. Please check your internet connection.');
        } else if (event.error === 'no-speech') {
          // User didn't speak, just silently stop
        } else {
          alert(`Voice recognition error: ${event.error}`);
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, []);

  const handleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in your browser. Please use Chrome, Edge, or Safari.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleAIBreakdown = async () => {
    if (!formData.title.trim()) {
      alert('Please enter a task title first');
      return;
    }

    setIsAILoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await api.getAIBreakdown(token, {
        title: formData.title,
        description: formData.description
      });
      
      setAISuggestions(response.subtasks || []);
      setSelectedSuggestions(response.subtasks.map((_, i) => i)); // Select all by default
      setShowAIModal(true);
    } catch (error) {
      console.error('AI breakdown error:', error);
      alert('Failed to get AI suggestions. Please try again.');
    } finally {
      setIsAILoading(false);
    }
  };

  const toggleSuggestion = (index) => {
    setSelectedSuggestions(prev => 
      prev.includes(index) 
        ? prev.filter(i => i !== index)
        : [...prev, index]
    );
  };

  const deleteSuggestion = (index) => {
    setAISuggestions(prev => prev.filter((_, i) => i !== index));
    setSelectedSuggestions(prev => prev.filter(i => i !== index).map(i => i > index ? i - 1 : i));
  };

  const addCustomSuggestion = () => {
    if (!customSubtask.trim()) return;
    
    setAISuggestions(prev => [...prev, { title: customSubtask.trim(), position: prev.length }]);
    setSelectedSuggestions(prev => [...prev, aiSuggestions.length]);
    setCustomSubtask('');
  };

  const acceptSelectedSuggestions = () => {
    const selected = selectedSuggestions
      .map(i => aiSuggestions[i])
      .map(s => ({ title: s.title, completed: false }));
    
    setSubtasks(selected);
    setShowAIModal(false);
    setAISuggestions([]);
    setSelectedSuggestions([]);
  };

  const acceptAllSuggestions = () => {
    setSubtasks(aiSuggestions.map(s => ({ title: s.title, completed: false })));
    setShowAIModal(false);
    setAISuggestions([]);
    setSelectedSuggestions([]);
  };

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  }, [errors]);

  const addSubtask = () => {
    setSubtasks([...subtasks, { title: '', completed: false }]);
  };

  const removeSubtask = (index) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  const updateSubtask = (index, value) => {
    const updated = [...subtasks];
    updated[index].title = value;
    setSubtasks(updated);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length < 3) {
      newErrors.title = 'Title must be at least 3 characters';
    } else if (formData.title.length > 255) {
      newErrors.title = 'Title cannot exceed 255 characters';
    }
    if (formData.description.length > 1000) {
      newErrors.description = 'Description cannot exceed 1000 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      await onSubmit({
        title: formData.title.trim(),
        description: formData.description.trim(),
        subtasks: subtasks.filter(s => s.title.trim())
      });
      if (!editingTask) {
        setFormData({ title: '', description: '' });
        setSubtasks([]);
      }
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setFormData({ title: '', description: '' });
    setSubtasks([]);
    setErrors({});
  };

  const isSpeechSupported = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;

  return (
    <div className="task-form-container">
      <div className="task-form-header">
        <h1>{editingTask ? 'Edit Task' : 'Create New Task'}</h1>
        <p>{editingTask ? 'Update your task' : 'Fill in the details'}</p>
      </div>

      <div className="task-form-card">
        <form onSubmit={handleSubmit} className="task-form">
          <div className="form-group">
            <label htmlFor="title">
              Task Title <span className="required">*</span>
            </label>
            <div className="input-with-voice">
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                maxLength={255}
                className={errors.title ? 'error' : ''}
                placeholder="Enter task title..."
              />
              {isSpeechSupported && (
                <button
                  type="button"
                  onClick={handleVoiceInput}
                  className={`voice-btn ${isListening ? 'listening' : ''}`}
                  title={isListening ? "Stop listening" : "Voice input"}
                >
                  <svg 
                    width="20" 
                    height="20" 
                    viewBox="0 0 24 24" 
                    fill="none" 
                    xmlns="http://www.w3.org/2000/svg"
                    className="mic-icon"
                  >
                    <path 
                      d="M12 1C10.34 1 9 2.34 9 4V12C9 13.66 10.34 15 12 15C13.66 15 15 13.66 15 12V4C15 2.34 13.66 1 12 1Z" 
                      fill="currentColor"
                    />
                    <path 
                      d="M19 10V12C19 15.87 15.87 19 12 19C8.13 19 5 15.87 5 12V10H3V12C3 16.42 6.28 20.11 10.5 20.88V24H13.5V20.88C17.72 20.11 21 16.42 21 12V10H19Z" 
                      fill="currentColor"
                    />
                  </svg>
                </button>
              )}
            </div>
            {errors.title && <span className="error-text">{errors.title}</span>}
            {isListening && <span className="listening-text">🎤 Listening...</span>}
            <div className="char-count">{formData.title.length}/255</div>
          </div>

          <div className="form-group">
            <label htmlFor="description">
              Description <span className="optional">(Optional)</span>
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              maxLength={1000}
              className={errors.description ? 'error' : ''}
              placeholder="Enter description..."
              rows={5}
            />
            {errors.description && <span className="error-text">{errors.description}</span>}
            <div className="char-count">{formData.description.length}/1000</div>
          </div>

          {/* AI Breakdown Button */}
          {!editingTask && (
            <button
              type="button"
              onClick={handleAIBreakdown}
              disabled={isAILoading || !formData.title.trim()}
              className="ai-breakdown-btn"
            >
              {isAILoading ? '🤖 AI is thinking...' : '🤖 AI Breakdown Task'}
            </button>
          )}

          {/* Subtasks */}
          {subtasks.length > 0 && (
            <div className="subtasks-section">
              <label>Subtasks ({subtasks.length})</label>
              {subtasks.map((subtask, index) => (
                <div key={index} className="subtask-item">
                  <span className="subtask-number">{index + 1}</span>
                  <input
                    type="text"
                    value={subtask.title}
                    onChange={(e) => updateSubtask(index, e.target.value)}
                    placeholder={`Subtask ${index + 1}`}
                    className="subtask-input"
                  />
                  <button
                    type="button"
                    onClick={() => removeSubtask(index)}
                    className="remove-subtask-btn"
                    title="Remove subtask"
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={addSubtask}
                className="add-subtask-btn"
              >
                + Add Subtask
              </button>
            </div>
          )}

          <div className="form-actions">
            <div className="primary-actions">
              <button
                type="submit"
                className={`submit-button ${isLoading ? 'loading' : ''}`}
                disabled={isLoading}
              >
                {isLoading ? 'Saving...' : (editingTask ? 'Update Task' : 'Create Task')}
              </button>

              {!editingTask && (
                <button
                  type="button"
                  className="reset-button"
                  onClick={handleReset}
                  disabled={isLoading}
                >
                  Reset
                </button>
              )}
            </div>

            <button
              type="button"
              className="cancel-button"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancel
            </button>
          </div>
        </form>

        {editingTask && (
          <div className="editing-info">
            <div className="info-card">
              <h4>📝 Editing Task</h4>
              <p><strong>Original Title:</strong> {editingTask.title}</p>
              {editingTask.description && (
                <p><strong>Original Description:</strong> {editingTask.description}</p>
              )}
              <p><strong>Status:</strong> {editingTask.completed ? 'Completed' : 'Pending'}</p>
              <p><strong>Created:</strong> {new Date(editingTask.created_at).toLocaleString()}</p>
            </div>
          </div>
        )}
      </div>

      {/* AI Suggestions Modal */}
      {showAIModal && (
        <div className="modal-overlay" onClick={() => setShowAIModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>🤖 AI Suggested Subtasks</h3>
            <p className="modal-subtitle">Select the subtasks you want to add</p>
            
            <div className="ai-suggestions-list">
              {aiSuggestions.map((suggestion, index) => (
                <div key={index} className="ai-suggestion-item-enhanced">
                  <input
                    type="checkbox"
                    checked={selectedSuggestions.includes(index)}
                    onChange={() => toggleSuggestion(index)}
                    className="suggestion-checkbox"
                  />
                  <span className="suggestion-text">{suggestion.title}</span>
                  <button
                    onClick={() => deleteSuggestion(index)}
                    className="delete-suggestion-btn"
                    title="Delete this suggestion"
                  >
                    🗑️
                  </button>
                </div>
              ))}
            </div>

            {/* Add Custom Subtask */}
            <div className="add-custom-section">
              <input
                type="text"
                value={customSubtask}
                onChange={(e) => setCustomSubtask(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && addCustomSuggestion()}
                placeholder="Add your own subtask..."
                className="custom-subtask-input"
              />
              <button
                onClick={addCustomSuggestion}
                className="add-custom-btn"
                disabled={!customSubtask.trim()}
              >
                + Add
              </button>
            </div>

            <div className="modal-actions">
              <button 
                onClick={acceptSelectedSuggestions} 
                className="accept-selected-btn"
                disabled={selectedSuggestions.length === 0}
              >
                ✓ Add Selected ({selectedSuggestions.length})
              </button>
              <button 
                onClick={acceptAllSuggestions} 
                className="accept-all-btn"
              >
                ✓✓ Accept All ({aiSuggestions.length})
              </button>
              <button 
                onClick={() => setShowAIModal(false)} 
                className="decline-btn"
              >
                ✕ Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskForm;