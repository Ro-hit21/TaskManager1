// components/Navbar.jsx
import React from 'react';

const Navbar = ({ currentPage, setCurrentPage, isAuthenticated, user, onLogout, onNavigateToAddTask, onNavigateToTasks }) => {
  
  const handleMyTasks = () => {
    if (onNavigateToTasks) {
      onNavigateToTasks();
    } else {
      setCurrentPage('tasks');
    }
  };

  const handleAddTask = () => {
    if (onNavigateToAddTask) {
      onNavigateToAddTask();
    } else {
      setCurrentPage('add-task');
    }
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <h1 className="nav-logo">TaskManager</h1>

        {isAuthenticated ? (
          <div className="nav-menu">
            <span className="welcome-text">Welcome, {user?.name}!</span>
            <button
              onClick={handleMyTasks}
              className={`nav-button ${currentPage === 'tasks' ? 'active' : ''}`}
            >
              My Tasks
            </button>
            <button
              onClick={handleAddTask}
              className={`nav-button ${currentPage === 'add-task' ? 'active' : ''}`}
            >
              Add Task
            </button>
            <button
              onClick={onLogout}
              className="nav-button logout"
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="nav-menu">
            <button
              onClick={() => setCurrentPage('login')}
              className={`nav-button ${currentPage === 'login' ? 'active' : ''}`}
            >
              Login
            </button>
            <button
              onClick={() => setCurrentPage('register')}
              className={`nav-button ${currentPage === 'register' ? 'active' : ''}`}
            >
              Register
            </button>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;