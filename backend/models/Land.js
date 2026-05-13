const mongoose = require('mongoose');
const { hashData } = require('../config/encryption');

const landSchema = new mongoose.Schema({
  propertyId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  owner: {
    userId: mongoose.Schema.Types.ObjectId,
    name: String,
    email: String,
    phone: String
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  area: {
    value: Number,
    unit: {
      type: String,
      enum: ['sqm', 'acres', 'hectares'],
      default: 'sqm'
    }
  },
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    country: String
  },
  documents: [{
    name: String,
    hash: String, // SHA-256 hash
    ipfsHash: String,
    uploadedAt: Date,
    verified: Boolean
  }],
  blockchainTxHash: {
    type: String,
    index: true
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'level1', 'level2', 'level3', 'approved', 'rejected'],
    default: 'pending'
  },
  verifiers: [{
    userId: mongoose.Schema.Types.ObjectId,
    level: Number,
    verifiedAt: Date,
    signature: String
  }],
  historicalRecords: [{
    action: String,
    timestamp: Date,
    actor: mongoose.Schema.Types.ObjectId,
    details: mongoose.Schema.Types.Mixed
  }],
  mapData: {
    bounds: {
      north: Number,
      south: Number,
      east: Number,
      west: Number
    },
    geoJson: mongoose.Schema.Types.Mixed,
    sketch: Buffer // FMB sketch data
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'disputed', 'transferred'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Create 2dsphere index for GIS queries
landSchema.index({ 'location.coordinates': '2dsphere' });

// Pre-save hook for hashing
landSchema.pre('save', function(next) {
  if (this.documents) {
    this.documents.forEach(doc => {
      if (doc.name && !doc.hash) {
        doc.hash = hashData(doc.name + doc.uploadedAt);
      }
    });
  }
  next();
});

module.exports = mongoose.model('Land', landSchema);