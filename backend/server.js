const express  = require('express');
const mongoose = require('mongoose');
const cors     = require('cors');
require('dotenv').config();

const app = express();

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    // Auto-seed default columns on first run
    const { Column } = require('./models');
    Column.countDocuments().then(count => {
      if (count === 0) {
        Column.insertMany([
          { colId: 'todo',       title: 'To do',      color: '#f59e0b', order: 0 },
          { colId: 'inprogress', title: 'In Progress', color: '#6366f1', order: 1 },
          { colId: 'done',       title: 'Done',        color: '#10b981', order: 2 },
        ]).then(() => console.log('✓ Default columns seeded'));
      }
    });
  })
  .catch(err => console.log('MongoDB error:', err));

app.use('/api/auth',    require('./routes/auth'));
app.use('/api/columns', require('./routes/columns'));
app.use('/api/cards',   require('./routes/cards'));

app.listen(5000, () => console.log('Server running on port 5000'));