const express = require('express');
const router = express.Router();
const clientController = require('../controllers/client.controller');
const validate = require('../middleware/validate');
const { createClientSchema, updateClientSchema } = require('../validators/client.validator');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/', clientController.getClients);
router.get('/regions/analytics', clientController.getRegionalAnalytics);
router.get('/:id', clientController.getClientById);
router.post('/', validate(createClientSchema), clientController.createClient);
router.put('/:id', validate(updateClientSchema), clientController.updateClient);
router.delete('/:id', clientController.deleteClient);

module.exports = router;

