const express = require('express');
const Land = require('../models/Land');
const User = require('../models/User');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');

const router = express.Router();

const VERIFICATION_LEVELS = {
  1: ['surveyor', 'verifier_level1'],
  2: ['verifier_level2'],
  3: ['verifier_level3', 'admin']
};

// Get pending verifications
router.get('/pending', authMiddleware, async (req, res) => {
  try {
    const userRole = req.user.role;
    const lands = await Land.find({ verificationStatus: 'pending' });

    res.json(lands);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Multi-level verification
router.post('/:propertyId/verify', authMiddleware, roleMiddleware(['verifier_level1', 'verifier_level2', 'verifier_level3', 'admin']), async (req, res) => {
  try {
    const { approvalStatus, signature, comments, verificationLevel } = req.body;
    const land = await Land.findOne({ propertyId: req.params.propertyId });

    if (!land) {
      return res.status(404).json({ error: 'Land not found' });
    }

    // Add verifier
    land.verifiers.push({
      userId: req.user.userId,
      level: verificationLevel || 1,
      verifiedAt: new Date(),
      signature
    });

    // Update verification status
    const verifierCount = land.verifiers.length;
    if (verifierCount === 1) {
      land.verificationStatus = 'level1';
    } else if (verifierCount === 2) {
      land.verificationStatus = 'level2';
    } else if (verifierCount >= 3) {
      land.verificationStatus = 'level3';
      if (approvalStatus === 'approved') {
        land.verificationStatus = 'approved';
      }
    }

    // Add to historical records
    land.historicalRecords.push({
      action: 'VERIFICATION',
      timestamp: new Date(),
      actor: req.user.userId,
      details: { level: verificationLevel, status: approvalStatus, comments }
    });

    await land.save();

    res.json({
      message: 'Verification recorded',
      verificationStatus: land.verificationStatus,
      verifiersCount: land.verifiers.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get verification history
router.get('/:propertyId/history', async (req, res) => {
  try {
    const land = await Land.findOne({ propertyId: req.params.propertyId })
      .populate('verifiers.userId', 'name email role')
      .populate('historicalRecords.actor', 'name email');

    if (!land) {
      return res.status(404).json({ error: 'Land not found' });
    }

    res.json({
      verifiers: land.verifiers,
      history: land.historicalRecords
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;