const express = require('express');
const router = express.Router();
const {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
  toggleTask
} = require('../controllers/taskController');
const authMiddleware = require('../middleware/auth');
const { taskValidation, validate } = require('../middleware/validation');

router.use(authMiddleware);

router.get('/', getTasks);
router.post('/', taskValidation, validate, createTask);
router.put('/:id', taskValidation, validate, updateTask);
router.delete('/:id', deleteTask);
router.patch('/:id/toggle', toggleTask);

module.exports = router;