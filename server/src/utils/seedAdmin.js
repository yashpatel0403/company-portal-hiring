require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const run = async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const email = (process.env.ADMIN_EMAIL || 'patelyashd0407@gmail.com').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.ADMIN_NAME || 'Super Admin';

  let admin = await User.findOne({ email });
  if (!admin) {
    admin = await User.create({ name, email, password, role: 'admin' });
    console.log('Seeded admin:', admin.email);
  } else {
    console.log('Admin already exists:', admin.email);
  }

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});