const { z } = require('zod');

const createTaskSchema = z.object({
  title: z.string().min(2, 'Task title is required'),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'in_review', 'done']).default('todo'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  points: z.number().int().min(1).max(100).default(5),
  type: z.string().default('Task'),
  projectId: z.string().optional().nullable(),
  sprintId: z.string().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable()
});

const updateTaskSchema = z.object({
  title: z.string().min(2).optional(),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'in_review', 'done']).optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  points: z.number().int().min(1).max(100).optional(),
  type: z.string().optional(),
  projectId: z.string().optional().nullable(),
  sprintId: z.string().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
  dueDate: z.string().optional().nullable()
});

const addCommentSchema = z.object({
  content: z.string().min(1, 'Comment content cannot be empty')
});

module.exports = {
  createTaskSchema,
  updateTaskSchema,
  addCommentSchema
};

