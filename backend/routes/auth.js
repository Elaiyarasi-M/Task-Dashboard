const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { User } = require('../models');

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, initials } = req.body;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ error: 'User already exists' });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hash,
      initials: initials || name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2),
      isAdmin: false,
    });
    res.json({
      success: true,
      user: {
        id: user._id, name: user.name, email: user.email,
        initials: user.initials, registeredAt: user.registeredAt,
        lastLogin: user.lastLogin, isAdmin: user.isAdmin,
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: 'User not found or account is unavailable' });
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid password' });
    user.lastLogin = new Date().toLocaleString();
    await user.save();
    const token = jwt.sign(
      { id: user._id, isAdmin: user.isAdmin },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      token,
      user: {
        id: user._id, name: user.name, email: user.email,
        initials: user.initials, registeredAt: user.registeredAt,
        lastLogin: user.lastLogin, isAdmin: user.isAdmin,
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all non-admin users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({ isAdmin: false });
    res.json(users.map(u => ({
      id: u._id, name: u.name, email: u.email,
      initials: u.initials, registeredAt: u.registeredAt,
      lastLogin: u.lastLogin, isAdmin: false,
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update profile
router.put('/profile/:id', async (req, res) => {
  try {
    const { name, email } = req.body;
    const initials = name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email: email.toLowerCase(), initials },
      { new: true }
    );
    res.json({
      id: user._id, name: user.name, email: user.email,
      initials: user.initials, registeredAt: user.registeredAt,
      lastLogin: user.lastLogin, isAdmin: user.isAdmin,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete user
router.delete('/user/:id', async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;