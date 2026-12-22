import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

function ensureDevDnsForSrv() {
  if (env.NODE_ENV === 'production' || !env.MONGO_URI.startsWith('mongodb+srv://')) {
    return;
  }
  const servers = dns.getServers();
  const isLoopbackOnly =
    servers.length > 0 && servers.every((addr) => addr === '127.0.0.1' || addr === '::1');
  if (isLoopbackOnly) {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  }
}

export async function connectDB() {
  if (!env.MONGO_URI) {
    console.warn('MONGO_URI is empty — starting without a MongoDB connection.');
    return false;
  }

  try {
    ensureDevDnsForSrv();
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`MongoDB connected (db: ${mongoose.connection.name}).`);
    return true;
  } catch (err) {
    console.error(`MongoDB connection failed: ${err.message}`);
    return false;
  }
}

export function getDbStatus() {
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}
