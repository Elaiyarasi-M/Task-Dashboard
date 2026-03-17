const router = require('express').Router();
const { Card } = require('../models');

// Create card
router.post('/', async (req, res) => {
  try {
    const card = await Card.create(req.body);
    res.json({ ...req.body, id: card._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update card (drag drop, assignees, comments etc)
router.put('/:id', async (req, res) => {
  try {
    const card = await Card.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!card) return res.status(404).json({ error: 'Card not found' });
    res.json({ ...req.body, id: card._id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete card
router.delete('/:id', async (req, res) => {
  try {
    await Card.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;