require('dotenv').config(); 

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors'); 

const apiRoutes = require('./routes/api'); 

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI; 
app.use(cors()); 
app.use(express.json()); 

mongoose.connect(MONGO_URI)
    .then(() => console.log('MongoDB Connected Successfully!'))
    .catch(err => {
        console.error('MongoDB connection error:', err);
        process.exit(1); 
    });

app.use('/api', apiRoutes);

app.get('/', (req, res) => {
    res.send('Subway Price Calculator API is running. Access endpoints via /api/...');
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});