const { z } = require('zod');

const createClientSchema = z.object({
  name: z.string().min(2, 'Client name is required'),
  company: z.string().min(2, 'Company name is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().optional().nullable(),
  region: z.string().default('North America'),
  dealValue: z.string().optional().default('$100,000'),
  tier: z.string().default('Enterprise'),
  status: z.string().default('Active'),
  healthScore: z.number().int().min(0).max(100).default(95)
});

const updateClientSchema = z.object({
  name: z.string().min(2).optional(),
  company: z.string().min(2).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional().nullable(),
  region: z.string().optional(),
  dealValue: z.string().optional(),
  tier: z.string().optional(),
  status: z.string().optional(),
  healthScore: z.number().int().min(0).max(100).optional()
});

module.exports = {
  createClientSchema,
  updateClientSchema
};

