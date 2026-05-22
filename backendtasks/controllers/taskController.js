const db = require('../config/database');

// @desc    Get all tasks for user
// @route   GET /api/tasks
// @access  Private
exports.getTasks = async (req, res) => {
  try {
    const userId = req.user.id;

    const [tasks] = await db.query(
      'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    // Parse subtasks JSON for each task
    const tasksWithSubtasks = tasks.map(task => {
      if (task.subtasks) {
        try {
          task.subtasks = JSON.parse(task.subtasks);
        } catch (e) {
          task.subtasks = [];
        }
      }
      return task;
    });

    res.status(200).json({
      success: true,
      count: tasksWithSubtasks.length,
      tasks: tasksWithSubtasks
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching tasks'
    });
  }
};

// @desc    Create new task
// @route   POST /api/tasks
// @access  Private
exports.createTask = async (req, res) => {
  try {
    const { title, description, subtasks } = req.body;
    const userId = req.user.id;

    // Convert subtasks array to JSON string for MySQL
    const subtasksJSON = subtasks && subtasks.length > 0 
      ? JSON.stringify(subtasks) 
      : null;

    const [result] = await db.query(
      'INSERT INTO tasks (user_id, title, description, subtasks, completed, created_at, updated_at) VALUES (?, ?, ?, ?, 0, NOW(), NOW())',
      [userId, title, description || '', subtasksJSON]
    );

    const [newTask] = await db.query(
      'SELECT * FROM tasks WHERE id = ?',
      [result.insertId]
    );

    // Parse subtasks JSON back to array
    const task = newTask[0];
    if (task.subtasks) {
      task.subtasks = JSON.parse(task.subtasks);
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      task
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating task'
    });
  }
};

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, subtasks } = req.body;
    const userId = req.user.id;

    // Check if task exists and belongs to user
    const [tasks] = await db.query(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (tasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Convert subtasks array to JSON string for MySQL
    const subtasksJSON = subtasks && subtasks.length > 0 
      ? JSON.stringify(subtasks) 
      : null;

    // Update task
    await db.query(
      'UPDATE tasks SET title = ?, description = ?, subtasks = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
      [title, description || '', subtasksJSON, id, userId]
    );

    const [updatedTask] = await db.query(
      'SELECT * FROM tasks WHERE id = ?',
      [id]
    );

    // Parse subtasks JSON back to array
    const task = updatedTask[0];
    if (task.subtasks) {
      task.subtasks = JSON.parse(task.subtasks);
    }

    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      task
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating task'
    });
  }
};

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if task exists and belongs to user
    const [tasks] = await db.query(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (tasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    // Delete task
    await db.query(
      'DELETE FROM tasks WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      message: 'Error deleting task'
    });
  }
};

// @desc    Toggle task completion
// @route   PATCH /api/tasks/:id/toggle
// @access  Private
exports.toggleTask = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    // Check if task exists and belongs to user
    const [tasks] = await db.query(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [id, userId]
    );

    if (tasks.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    const task = tasks[0];
    const newCompletedStatus = task.completed === 1 ? 0 : 1;

    // Toggle completion
    await db.query(
      'UPDATE tasks SET completed = ?, updated_at = NOW() WHERE id = ? AND user_id = ?',
      [newCompletedStatus, id, userId]
    );

    const [updatedTask] = await db.query(
      'SELECT * FROM tasks WHERE id = ?',
      [id]
    );

    // Parse subtasks JSON back to array
    const taskResult = updatedTask[0];
    if (taskResult.subtasks) {
      try {
        taskResult.subtasks = JSON.parse(taskResult.subtasks);
      } catch (e) {
        taskResult.subtasks = [];
      }
    }

    res.status(200).json({
      success: true,
      message: 'Task status updated successfully',
      task: taskResult
    });
  } catch (error) {
    console.error('Toggle task error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating task status'
    });
  }
};