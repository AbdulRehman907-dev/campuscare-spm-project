/* storage.js - JSON data access and identity helpers */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_FILE = path.join(__dirname, '..', 'database', 'campus-data.json');

function makeHash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex');
}

function timestamp() {
  return new Date().toISOString();
}

function nextIdentifier(collection, initial = 1) {
  const largest = collection.reduce((maximum, record) => Math.max(maximum, Number(record.id) || 0), initial - 1);
  return largest + 1;
}

function loadStore() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function saveStore(store) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function initializeStore() {
  if (fs.existsSync(DATA_FILE)) return;

  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  saveStore({
    users: [{
      id: 1,
      name: 'Maintenance Admin',
      regNo: '',
      email: 'adminpanel@gmail.com',
      password: makeHash('Admin123'),
      role: 'admin',
      createdAt: timestamp()
    }],
    complaints: [],
    status_updates: []
  });
}

initializeStore();

module.exports = {
  loadStore,
  saveStore,
  makeHash,
  timestamp,
  nextIdentifier
};
