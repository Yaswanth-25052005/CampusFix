import path from 'node:path';
import { pathToFileURL } from 'node:url';
import '../config/env.js';
import connectDB, { disconnectDB } from '../config/db.js';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Provisions an admin account using environment-supplied credentials.
 * Refuses to modify or overwrite any existing account.
 */
export const provisionAdmin = async ({
  name = process.env.ADMIN_NAME,
  email = process.env.ADMIN_EMAIL,
  password = process.env.ADMIN_PASSWORD,
} = {}) => {
  const normalizedName = typeof name === 'string' ? name.trim() : '';
  const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!normalizedName || !normalizedEmail || !rawPassword) {
    throw new Error(
      'Missing required environment variables: ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.'
    );
  }

  if (normalizedName.length < 2 || normalizedName.length > 80) {
    throw new Error('ADMIN_NAME must be between 2 and 80 characters.');
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new Error('ADMIN_EMAIL must be a valid email address.');
  }

  if (rawPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    if (existingUser.role === 'admin') {
      console.log(`Admin account already exists for ${existingUser.email}. No changes made.`);
      return { created: false, user: existingUser };
    }

    throw new Error(
      `Account for ${existingUser.email} already exists with role '${existingUser.role}'. Aborting to prevent accidental account modification.`
    );
  }

  const adminUser = await User.create({
    name: normalizedName,
    email: normalizedEmail,
    password: rawPassword,
    role: 'admin',
  });

  console.log(`Admin account provisioned successfully for ${adminUser.email}.`);
  return { created: true, user: adminUser };
};

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectExecution) {
  try {
    await connectDB();
    await provisionAdmin();
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Admin provisioning failed:', error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  }
}
