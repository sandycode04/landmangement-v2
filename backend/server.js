const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const { initializeBlockchain } = require('./config/blockchain');

dotenv.config();

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Database Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/land-mgmt', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => {
  console.log('✓ MongoDB connected');
}).catch(err => {
  console.error('✗ MongoDB connection failed:', err);
  process.exit(1);
});

// Initialize Blockchain
initializeBlockchain().then(() => {
  console.log('✓ Blockchain initialized');
}).catch(err => {
  console.error('✗ Blockchain initialization failed:', err);
});

// Routes
app.use('/api/land', require('./routes/land'));
app.use('/api/verification', require('./routes/verification'));
app.use('/api/gis', require('./routes/gis'));
app.use('/api/ipfs', require('./routes/ipfs'));
app.use('/api/auth', require('./routes/auth'));

// Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'Server running', timestamp: new Date() });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    status: err.status || 500
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});