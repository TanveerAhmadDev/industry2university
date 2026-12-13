// Vercel entry point: Vercel runs this file as a serverless function.
// Locally you still use `npm run dev` (src/server.js), which calls app.listen().
require('dotenv').config();
module.exports = require('../src/app');
