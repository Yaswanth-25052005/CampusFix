import mongoose from 'mongoose';

/**
 * Redacts embedded credentials from MongoDB URIs if present in error messages.
 */
const sanitizeMessage = (message = '') =>
  message.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://***:***@');

/**
 * Connects to MongoDB Atlas using process.env.MONGO_URI.
 * Throws a safe error when MONGO_URI is missing or connection fails.
 */
const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    throw new Error('MONGO_URI is missing in environment configuration.');
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(
      `MongoDB Atlas connected (host: ${conn.connection.host}, db: ${conn.connection.name})`
    );
    return conn;
  } catch (error) {
    const safeMessage = sanitizeMessage(error?.message || 'Unknown database connection error');
    console.error(`MongoDB connection failed: ${safeMessage}`);
    throw new Error(safeMessage);
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};

export default connectDB;
