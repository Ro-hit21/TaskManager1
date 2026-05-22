// App.jsx - Main Application Entry Point
import React, { useState, useEffect } from 'react';
import './App.css';
import ErrorBoundary from './components/ErrorBoundary';
import Navbar from './components/Navbar';
import Register from './components/Register';
import Login from './components/Login';
import TaskList from './components/TaskList';
import TaskForm from './components/TaskForm';
import api from './services/api';

function App() {
  const [currentPage, setCurrentPage] = useState('login');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [editingTask, setEditingTask] = useState(null);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);

  // Single useEffect handles everything - localStorage + session
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    const isActive = sessionStorage.getItem('appActive');

    if (savedToken && savedUser) {
      if (!isActive) {
        // Tab was closed and reopened → logout
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setCurrentPage('login');
        return;
      }

      // Refresh happened → stay logged in
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
      setCurrentPage('tasks');
      fetchTasks(savedToken);
    }

    // Set session flag
    sessionStorage.setItem('appActive', 'true');

    // Remove session flag when tab closes
    const handleBeforeUnload = () => {
      sessionStorage.removeItem('appActive');
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  const fetchTasks = async (authToken) => {
    setIsLoadingTasks(true);
    try {
      const response = await api.getTasks(authToken);
      setTasks(response.tasks || []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    } finally {
      setIsLoadingTasks(false);
    }
  };

  const handleLogin = (response) => {
    setUser(response.user);
    setToken(response.token);
    setIsAuthenticated(true);
    setCurrentPage('tasks');

    localStorage.setItem('token', response.token);
    localStorage.setItem('user', JSON.stringify(response.user));
    sessionStorage.setItem('appActive', 'true');

    fetchTasks(response.token);
  };

  const handleRegister = (response) => {
    setUser(response.user);
    setToken(response.token);
    setIsAuthenticated(true);
    setCurrentPage('tasks');

    localStorage.setItem('token', response.token);
    localStorage.setItem('user', JSON.stringify(response.user));
    sessionStorage.setItem('appActive', 'true');

    fetchTasks(response.token);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    setIsAuthenticated(false);
    setTasks([]);
    setEditingTask(null);
    setCurrentPage('login');

    localStorage.removeItem('token');
    localStorage.removeItem('user');
    sessionStorage.removeItem('appActive');
  };

  const handleAddTask = async (taskData) => {
    try {
      const response = await api.createTask(token, taskData);
      setTasks([...tasks, response.task]); // Backend already includes subtasks
      setEditingTask(null);
      setCurrentPage('tasks');
    } catch (error) {
      console.error('Error creating task:', error);
      alert('Failed to create task. Please try again.');
    }
  };

  const handleUpdateTask = async (taskData) => {
    try {
      const response = await api.updateTask(token, editingTask.id, taskData);
      const updatedTasks = tasks.map(task =>
        task.id === editingTask.id ? response.task : task
      );
      setTasks(updatedTasks);
      setEditingTask(null);
      setCurrentPage('tasks');
    } catch (error) {
      console.error('Error updating task:', error);
      alert('Failed to update task. Please try again.');
    }
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setCurrentPage('add-task');
  };

  const handleDeleteTask = async (taskId) => {
    try {
      await api.deleteTask(token, taskId);
      setTasks(tasks.filter(task => task.id !== taskId));
    } catch (error) {
      console.error('Error deleting task:', error);
      alert('Failed to delete task. Please try again.');
    }
  };

  const handleToggleComplete = async (taskId) => {
    try {
      const response = await api.toggleTask(token, taskId);
      const updatedTasks = tasks.map(task =>
        task.id === taskId ? response.task : task
      );
      setTasks(updatedTasks);
    } catch (error) {
      console.error('Error toggling task:', error);
      alert('Failed to update task status. Please try again.');
    }
  };

  // Navigate to Add Task and clear editing state
  const handleNavigateToAddTask = () => {
    setEditingTask(null);
    setCurrentPage('add-task');
  };

  // Navigate to Tasks and clear editing state
  const handleNavigateToTasks = () => {
    setEditingTask(null);
    if (currentPage === 'tasks') {
      setCurrentPage('loading');
      setTimeout(() => setCurrentPage('tasks'), 0);
    } else {
      setCurrentPage('tasks');
    }
  };

  const renderPage = () => {
    switch (currentPage) {
      case 'register':
        return <Register onRegister={handleRegister} setCurrentPage={setCurrentPage} />;
      case 'login':
        return <Login onLogin={handleLogin} setCurrentPage={setCurrentPage} />;
      case 'loading':
        return null;
      case 'tasks':
        return isLoadingTasks ? (
          <div className="loading-container">
            <div className="loading-icon">⏳</div>
            <p className="loading-text">Loading tasks...</p>
          </div>
        ) : (
          <TaskList
            tasks={tasks}
            onEditTask={handleEditTask}
            onDeleteTask={handleDeleteTask}
            onToggleComplete={handleToggleComplete}
          />
        );
      case 'add-task':
        return (
          <TaskForm
            onSubmit={editingTask ? handleUpdateTask : handleAddTask}
            editingTask={editingTask}
            onCancel={() => {
              setEditingTask(null);
              setCurrentPage('tasks');
            }}
          />
        );
      default:
        return <Login onLogin={handleLogin} setCurrentPage={setCurrentPage} />;
    }
  };

  return (
    <ErrorBoundary>
      <div className="App">
        <Navbar
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          isAuthenticated={isAuthenticated}
          user={user}
          onLogout={handleLogout}
          onNavigateToAddTask={handleNavigateToAddTask}
          onNavigateToTasks={handleNavigateToTasks}
        />
        <main className="main-content">
          <div className="container">
            {renderPage()}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  );
}

export default App;
