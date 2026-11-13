const express = require('express');
const app = require('./backend/server');

if (typeof app !== 'function' || typeof app.listen !== 'function') {
  throw new TypeError('Backend harus mengekspor aplikasi Express.');
}

module.exports = app;
