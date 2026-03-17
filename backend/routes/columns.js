const router = require('express').Router();
const { Column, Card } = require('../models');

// Get all columns with their cards
router.get('/', async (req, res) => {
  try {
    const columns = await Column.find().sort('order');
    const cards   = await Card.find();
    const result  = columns.map(col => ({
      id:    col.colId,
      title: col.title,
      color: col.color,
      cards: cards
        .filter(c => c.columnId === col.colId)
        .map(c => ({
          id:            c._id,
          title:         c.title,
          desc:          c.desc,
          status:        c.status,
          priority:      c.priority,
          date:          c.date,
          dueRange:      c.dueRange,
          tags:          c.tags,
          assignees:     c.assignees,
          comments_list: c.comments_list,
          activity:      c.activity,
          columnId:      c.columnId,
          created:       c.created,
        }))
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a new column
router.post('/', async (req, res) => {
  try {
    const { id, title, color, order } = req.body;
    const col = await Column.create({ colId: id, title, color, order });
    res.json({ id: col.colId, title: col.title, color: col.color, cards: [] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;