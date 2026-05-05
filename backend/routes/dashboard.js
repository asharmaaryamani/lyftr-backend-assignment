const express = require('express');
const Task = require('../models/Task');
const Project = require('../models/Project');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/:projectId', auth, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId).populate('members', 'name email');
    if (!project) return res.status(404).json({ message: 'Project not found' });

    const isMember = project.members.some(m => m._id.toString() === req.user._id.toString());
    if (!isMember) return res.status(403).json({ message: 'Access denied' });

    const tasks = await Task.find({ project: req.params.projectId }).populate('assignedTo', 'name');

    const totalTasks = tasks.length;
    const byStatus = {
      'To Do': tasks.filter(t => t.status === 'To Do').length,
      'In Progress': tasks.filter(t => t.status === 'In Progress').length,
      'Done': tasks.filter(t => t.status === 'Done').length
    };

    const now = new Date();
    const overdueTasks = tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'Done').length;

    // Tasks per user
    const tasksByUser = {};
    tasks.forEach(t => {
      if (t.assignedTo) {
        const name = t.assignedTo.name;
        tasksByUser[name] = (tasksByUser[name] || 0) + 1;
      }
    });

    res.json({ totalTasks, byStatus, overdueTasks, tasksByUser });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
