/**
 * Pre-test helper: downloads the mongodb-memory-server binary (if not yet
 * cached) in a SINGLE process, before vitest spawns parallel workers.
 *
 * Without this, the first-ever test run on a new machine races multiple
 * workers against the same download lock and fails with
 * "UnableToUnlockLockfileError". Running this first is harmless when the
 * binary is already cached (exits in a few seconds).
 */
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
await replSet.stop();
console.log('mongodb-memory-server binary ready (cached or downloaded).');
