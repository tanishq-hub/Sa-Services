import mongoose from 'mongoose';

let connectionState = 'disconnected';

export async function connectToMongo() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    connectionState = 'unconfigured';
    console.warn('[SA Services API] MONGODB_URI is not set. Database endpoints will return 503.');
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    connectionState = 'connected';
    console.log('[SA Services API] Connected to MongoDB.');
    return true;
  } catch (err) {
    connectionState = 'error';
    console.error('[SA Services API] MongoDB connection failed:', err instanceof Error ? err.message : err);
    return false;
  }
}

export function isMongoConnected() {
  return mongoose.connection.readyState === 1;
}

export function getMongoStatus() {
  return {
    connected: isMongoConnected(),
    state: isMongoConnected() ? 'connected' : connectionState,
  };
}
