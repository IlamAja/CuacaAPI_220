const express = require('express');
const cors = require('cors');
require('dotenv').config();
const path = require('path'); // Tambahkan ini

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve UI files - pastikan path benar
app.use(express.static(path.join(__dirname, '../weather-api-ui')));

const weatherRoutes = require('./routes');
app.use('/api', weatherRoutes);

// Route untuk halaman utama
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../weather-api-ui/index.html'));
});

// Handle 404
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
  console.log(`Open http://localhost:${port} in your browser`);
});