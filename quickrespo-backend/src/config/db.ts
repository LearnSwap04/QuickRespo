import mongoose from 'mongoose';
import { env } from './env';

/** Connects to MongoDB using the configured URI. */
export async function connectDB(): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongodbUri);
  console.log('[DB] Connected to MongoDB');
}
