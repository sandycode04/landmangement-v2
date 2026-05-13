const express = require('express');
const multer = require('multer');
const create = require('ipfs-http-client');
const Land = require('../models/Land');
const { authMiddleware } = require('../middleware/auth');
const { hashData } = require('../config/encryption');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// IPFS client
let ipfsClient;
const initIPFS = async () => {
  try {
    ipfsClient = create({
      host: process.env.IPFS_HOST || 'localhost',
      port: process.env.IPFS_PORT || 5001,
      protocol: process.env.IPFS_PROTOCOL || 'http'
    });
  } catch (error) {
    console.error('IPFS connection error:', error);
  }
};

initIPFS();

// Upload document to IPFS
router.post('/upload/:propertyId', authMiddleware, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    // Upload to IPFS
    const result = await ipfsClient.add(req.file.buffer);
    const ipfsHash = result.path;

    // Update land document
    const land = await Land.findOne({ propertyId: req.params.propertyId });
    if (!land) {
      return res.status(404).json({ error: 'Land not found' });
    }

    const documentHash = hashData(req.file.buffer.toString());

    land.documents.push({
      name: req.file.originalname,
      hash: documentHash,
      ipfsHash,
      uploadedAt: new Date(),
      verified: false
    });

    await land.save();

    res.json({
      message: 'Document uploaded successfully',
      ipfsHash,
      documentHash,
      filesize: req.file.size
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Retrieve document from IPFS
router.get('/download/:ipfsHash', async (req, res) => {
  try {
    const chunks = [];
    for await (const chunk of ipfsClient.cat(req.params.ipfsHash)) {
      chunks.push(chunk);
    }

    const content = Buffer.concat(chunks);
    res.set('Content-Type', 'application/octet-stream');
    res.send(content);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all documents for a land
router.get('/documents/:propertyId', async (req, res) => {
  try {
    const land = await Land.findOne({ propertyId: req.params.propertyId });
    if (!land) {
      return res.status(404).json({ error: 'Land not found' });
    }

    res.json(land.documents);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;