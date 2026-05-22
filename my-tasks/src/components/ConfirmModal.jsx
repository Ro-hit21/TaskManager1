// components/ConfirmModal.jsx
import React from 'react';

const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="confirm-modal-overlay" onClick={onCancel}>
      <div className="confirm-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="confirm-modal-icon">⚠️</div>
        <h3 className="confirm-modal-title">{title}</h3>
        <p className="confirm-modal-message">{message}</p>
        <div className="confirm-modal-actions">
          <button onClick={onConfirm} className="confirm-yes-btn">
            Yes, Delete
          </button>
          <button onClick={onCancel} className="confirm-no-btn">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;