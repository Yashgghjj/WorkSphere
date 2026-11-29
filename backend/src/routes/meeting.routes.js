const express = require('express');
const router = express.Router();
const meetingController = require('../controllers/meeting.controller');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

router.get('/', meetingController.getMeetings);
router.post('/', meetingController.createMeeting);
router.delete('/:id', meetingController.deleteMeeting);

router.get('/notes', meetingController.getNotes);
router.post('/notes', meetingController.createNote);
router.put('/notes/:id', meetingController.updateNote);
router.delete('/notes/:id', meetingController.deleteNote);

module.exports = router;
