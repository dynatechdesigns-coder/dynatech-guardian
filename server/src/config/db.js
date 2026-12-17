import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { env } from './env.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  if (env.googleClientId) await User.createIndexes();
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}
