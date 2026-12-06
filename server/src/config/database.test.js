import { describe, it, expect, vi, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { logger } from './logger.js';
import { connectDatabase } from './database.js';

describe('database.connectDatabase', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs a concise Atlas IP whitelist and MONGODB_URI hint on MongooseServerSelectionError', async () => {
    const serverSelectionErr = new Error(
      "Could not connect to any servers in your MongoDB Atlas cluster. One common reason is that you're trying to access the database from an IP that isn't whitelisted."
    );
    serverSelectionErr.name = 'MongooseServerSelectionError';
    serverSelectionErr.reason = { type: 'ReplicaSetNoPrimary', servers: new Map([['cluster0', {}]]) };

    vi.spyOn(mongoose, 'connect').mockRejectedValueOnce(serverSelectionErr);
    const errorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});

    await expect(connectDatabase()).rejects.toThrow(serverSelectionErr);

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('MongoDB Atlas'),
      expect.objectContaining({
        name: 'MongooseServerSelectionError',
        hint: expect.stringContaining('IP whitelist'),
      })
    );
  });

  it('logs a concise network/URI diagnostic hint on ECONNREFUSED/ENOTFOUND without dumping raw topology', async () => {
    const netErr = new Error('connect ECONNREFUSED 127.0.0.1:27017');
    netErr.name = 'MongoNetworkError';

    vi.spyOn(mongoose, 'connect').mockRejectedValueOnce(netErr);
    const errorSpy = vi.spyOn(logger, 'error').mockImplementation(() => {});

    await expect(connectDatabase()).rejects.toThrow(netErr);

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining('MongoDB connection failed'),
      expect.objectContaining({
        name: 'MongoNetworkError',
        hint: expect.stringContaining('MONGODB_URI'),
      })
    );
  });

  it('logs connected host on success', async () => {
    const fakeConn = { connection: { host: 'cluster0.example.mongodb.net' } };
    vi.spyOn(mongoose, 'connect').mockResolvedValueOnce(fakeConn);
    const infoSpy = vi.spyOn(logger, 'info').mockImplementation(() => {});

    const result = await connectDatabase();

    expect(result).toBe(fakeConn);
    expect(infoSpy).toHaveBeenCalledWith('MongoDB connected: cluster0.example.mongodb.net');
  });
});
