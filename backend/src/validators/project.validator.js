const { z } = require('zod');

const createProjectSchema = z.object({
  key: z.string().min(2).max(10).toUpperCase(),
  name: z.string().min(2, 'Project name must be at least 2 characters'),
  category: z.string().default('Software & DevOps'),
  description: z.string().optional(),
  dealsValue: z.string().optional(),
  deadline: z.string().optional().nullable(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default('#FA6400'),
  clientId: z.string().optional().nullable(),
  managerId: z.string().optional().nullable()
});

const updateProjectSchema = z.object({
  name: z.string().min(2).optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  status: z.enum(['active', 'completed', 'on_hold', 'archived']).optional(),
  dealsValue: z.string().optional(),
  deadline: z.string().optional().nullable(),
  progress: z.number().min(0).max(100).optional(),
  color: z.string().optional(),
  clientId: z.string().optional().nullable(),
  managerId: z.string().optional().nullable()
});

module.exports = {
  createProjectSchema,
  updateProjectSchema
};

