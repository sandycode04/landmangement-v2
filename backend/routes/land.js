const express = require('express');
const Land = require('../models/Land');
const { authMiddleware, roleMiddleware } = require('../middleware/auth');
const { hashData, encryptData } = require('../config/encryption');
const { addLandToBlockchain } = require('../config/blockchain');

const router = express.Router();

// Register new land
router.post('/register', authMiddleware, async (req, res) => {
  try {
    const { propertyId, address, coordinates, area, documents, mapData } = req.body;

    // Check if property already exists
    let land = await Land.findOne({ propertyId });
    if (land) {
      return res.status(400).json({ error: 'Property already registered' });
    }

    land = new Land({
      propertyId,
      owner: {
        userId: req.user.userId,
        name: req.body.ownerName,
        email: req.user.email,
        phone: req.body.phone
      },
      location: {
        type: 'Point',
        coordinates: [coordinates.longitude, coordinates.latitude]
      },
      area,
      address,
      documents: documents || [],
      mapData,
      verificationStatus: 'pending'
    });

    await land.save();

    res.status(201).json({
      message: 'Land registered successfully',
      land: {
        id: land._id,
        propertyId: land.propertyId,
        status: land.verificationStatus
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get land details
router.get('/:propertyId', async (req, res) => {
  try {
    const land = await Land.findOne({ propertyId: req.params.propertyId })
      .populate('owner.userId', 'name email');

    if (!land) {
      return res.status(404).json({ error: 'Land not found' });
    }

    res.json(land);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get nearby lands (GIS query)
router.get('/nearby/:longitude/:latitude/:distance', async (req, res) => {
  try {
    const { longitude, latitude, distance } = req.params;

    const lands = await Land.find({
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: parseFloat(distance) * 1000 // Convert km to meters
        }
      }
    });

    res.json(lands);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update land
router.put('/:propertyId', authMiddleware, async (req, res) => {
  try {
    const land = await Land.findOne({ propertyId: req.params.propertyId });

    if (!land) {
      return res.status(404).json({ error: 'Land not found' });
    }

    // Verify ownership
    if (land.owner.userId.toString() !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    Object.assign(land, req.body);
    await land.save();

    res.json({ message: 'Land updated successfully', land });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;