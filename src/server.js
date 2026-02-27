const express = require('express');
const cors = require('cors');
require('dotenv').config();

const identifyRoutes = require('./routes/identifyRoutes');

const app = express();
const PORT = process.env.PORT || 3000;


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Bitespeed Identity Reconciliation API',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      identify: '/identify (POST)'
    },
    documentation: 'https://github.com/harshit5556/identity-reconciliation-api',
    author: 'Harshit'
  });
});


app.use('/', identifyRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    database: 'Connected to Supabase'
  });
});


app.use((req, res) => {
  res.status(404).json({ 
    error: 'Route not found',
    availableRoutes: {
      'GET /': 'API Information',
      'GET /health': 'Health Check',
      'POST /identify': 'Identity Reconciliation'
    }
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Identify endpoint: http://localhost:${PORT}/identify`);
});

module.exports = app;