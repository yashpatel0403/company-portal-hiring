const express = require('express');
const {
    getActiveJobs,
    getActiveJobById,
    getAllJobsAdmin,
    createJob,
    updateJob,
    toggleJobStatus,
    deleteJob,
} = require('../controllers/jobController');

// Adjust path/exports to match your auth middleware
const { protect, adminOnly } = require('../middleware/authMiddleware');

const publicJobRouter = express.Router();
publicJobRouter.get('/', getActiveJobs);
publicJobRouter.get('/:id', getActiveJobById);

const adminJobRouter = express.Router();
adminJobRouter.use(protect, adminOnly);
adminJobRouter.get('/', getAllJobsAdmin);
adminJobRouter.post('/', createJob);
adminJobRouter.put('/:id', updateJob);
adminJobRouter.patch('/:id/toggle', toggleJobStatus);
adminJobRouter.delete('/:id', deleteJob);

module.exports = { publicJobRouter, adminJobRouter };