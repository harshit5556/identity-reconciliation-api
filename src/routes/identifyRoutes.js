const express = require('express');
const IdentifyController = require('../controllers/identifyController');

const router = express.Router();

router.post('/identify', IdentifyController.identify);

module.exports = router;