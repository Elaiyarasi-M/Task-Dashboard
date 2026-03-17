const mongoose = require('mongoose');

// ── USER SCHEMA ──
const UserSchema = new mongoose.Schema({
  name:         { type: String, required: true },
  email:        { type: String, required: true, unique: true },
  password:     { type: String, required: true },
  initials:     { type: String, default: '' },
  isAdmin:      { type: Boolean, default: false },
  registeredAt: { type: String, default: () => new Date().toLocaleString() },
  lastLogin:    { type: String, default: '—' },
});

// ── CARD SCHEMA ──
const CardSchema = new mongoose.Schema({
  title:         { type: String, required: true },
  desc:          { type: String, default: '' },
  status:        { type: String, default: 'Not Started' },
  priority:      { type: String, default: 'Low' },
  date:          { type: String, default: '' },
  dueRange:      { type: String, default: 'TBD' },
  tags:          [String],
  assignees:     [String],
  comments_list: [{
    who:  String,
    text: String,
    time: String,
    day:  String,
  }],
  activity: [{
    who:  String,
    text: String,
    time: String,
    date: String,
  }],
  columnId: { type: String, required: true },
  created:  { type: String, default: () => new Date().toLocaleString() },
});

// ── COLUMN SCHEMA ──
const ColumnSchema = new mongoose.Schema({
  colId: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  color: { type: String, default: '#6366f1' },
  order: { type: Number, default: 0 },
});

module.exports = {
  User:   mongoose.model('User',   UserSchema),
  Card:   mongoose.model('Card',   CardSchema),
  Column: mongoose.model('Column', ColumnSchema),
};