import { describe, it, expect, beforeEach } from 'vitest';
import mongoose from 'mongoose';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { fileURLToPath } from 'url';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../../../models/user.model.js';
import { AdminBootstrap } from '../../../models/adminBootstrap.model.js';
import { provisionAdmin } from '../../../services/adminProvision.service.js';
import { verifyPassword } from '../../../services/password.service.js';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const seedScriptPath = path.resolve(__dirname, '../../../../scripts/seedAdmin.js');

describe('Secure Initial Admin Provisioning', () => {
  const validAdminData = {
    email: 'admin.initial@example.com',
    password: 'SuperAdminPass123!',
    firstName: 'System',
    lastName: 'Administrator',
  };

  beforeEach(async () => {
    await User.deleteMany({});
    await AdminBootstrap.deleteMany({});
  });

  describe('provisionAdmin service', () => {
    it('1. should successfully provision the first administrator', async () => {
      const user = await provisionAdmin(validAdminData);

      expect(user).toBeDefined();
      expect(user.email).toBe('admin.initial@example.com');
      expect(user.firstName).toBe('System');
      expect(user.lastName).toBe('Administrator');
      expect(user.role).toBe(ROLES.ADMIN);
      expect(user.status).toBe(USER_STATUS.ACTIVE);

      // Verify in DB
      const dbUser = await User.findOne({ email: 'admin.initial@example.com' });
      expect(dbUser).toBeDefined();
      expect(dbUser.role).toBe(ROLES.ADMIN);
      expect(dbUser.status).toBe(USER_STATUS.ACTIVE);

      // Verify bootstrap lock record is created
      const lock = await AdminBootstrap.findById('initial_admin_lock');
      expect(lock).toBeDefined();
      expect(lock.provisionedByEmail).toBe('admin.initial@example.com');
      expect(lock.provisionedAt).toBeInstanceOf(Date);
    });

    it('2. should correctly store and verify the password using Argon2id', async () => {
      await provisionAdmin(validAdminData);

      const dbUser = await User.findOne({ email: 'admin.initial@example.com' }).select('+passwordHash');
      expect(dbUser.passwordHash).toBeDefined();
      expect(dbUser.passwordHash.startsWith('$argon2id$')).toBe(true);

      const isMatch = await verifyPassword(dbUser.passwordHash, validAdminData.password);
      expect(isMatch).toBe(true);

      const isWrongMatch = await verifyPassword(dbUser.passwordHash, 'WrongPassword123!');
      expect(isWrongMatch).toBe(false);
    });

    it('3. should never expose passwordHash or plaintext password in service response', async () => {
      const user = await provisionAdmin(validAdminData);

      expect(user.passwordHash).toBeUndefined();
      expect(user.password).toBeUndefined();

      const serialized = JSON.stringify(user);
      expect(serialized).not.toContain(validAdminData.password);
      expect(serialized).not.toContain('$argon2id$');
    });

    it('4. should reject provisioning when an active administrator already exists', async () => {
      await provisionAdmin(validAdminData);

      await expect(
        provisionAdmin({
          email: 'admin.second@example.com',
          password: 'SecondAdminPass123!',
          firstName: 'Second',
          lastName: 'Admin',
        })
      ).rejects.toThrow(/already exists|already provisioned|already been provisioned/i);

      const admins = await User.find({ role: ROLES.ADMIN });
      expect(admins.length).toBe(1);
    });

    it('5. should reject provisioning when an administrator exists in suspended or rejected status', async () => {
      // Pre-create suspended admin directly
      await User.create({
        email: 'suspended.admin@example.com',
        passwordHash: 'dummyHashForTestOnly',
        firstName: 'Suspended',
        lastName: 'Admin',
        role: ROLES.ADMIN,
        status: USER_STATUS.SUSPENDED,
      });

      await expect(provisionAdmin(validAdminData)).rejects.toThrow(/already exists|already provisioned/i);
    });

    it('6. should reject provisioning when a bootstrap lock record already exists', async () => {
      // Simulate that a bootstrap lock was previously committed, but User was purged
      await AdminBootstrap.create({
        _id: 'initial_admin_lock',
        provisionedByEmail: 'prior.admin@example.com',
        provisionedAt: new Date(),
      });

      await expect(provisionAdmin(validAdminData)).rejects.toThrow(/already been provisioned|already exists/i);

      const count = await User.countDocuments();
      expect(count).toBe(0);
    });

    it('7. should reject email collision without modifying existing account', async () => {
      // Create a trainee with the target email
      const trainee = await User.create({
        email: 'admin.initial@example.com',
        passwordHash: 'dummyHashForTestOnly',
        firstName: 'Trainee',
        lastName: 'User',
        role: ROLES.TRAINEE,
        status: USER_STATUS.ACTIVE,
      });

      await expect(provisionAdmin(validAdminData)).rejects.toThrow(/already exists/i);

      // Verify the trainee was not modified or escalated
      const freshUser = await User.findById(trainee._id);
      expect(freshUser.role).toBe(ROLES.TRAINEE);
      expect(freshUser.firstName).toBe('Trainee');
    });

    it('8. should reject weak passwords lacking required character classes', async () => {
      const weakPasswords = [
        'short1!', // < 8 characters
        'alllowercase123!', // No uppercase
        'ALLUPPERCASE123!', // No lowercase
        'NoDigitsHere!', // No digits
        'NoSpecialChar123', // No special char
      ];

      for (const password of weakPasswords) {
        await expect(
          provisionAdmin({
            ...validAdminData,
            password,
          })
        ).rejects.toThrow(/password/i);
      }

      const count = await User.countDocuments();
      expect(count).toBe(0);
    });

    it('9. should reject invalid email, empty first name, or empty last name', async () => {
      await expect(
        provisionAdmin({
          ...validAdminData,
          email: 'not-an-email',
        })
      ).rejects.toThrow(/email/i);

      await expect(
        provisionAdmin({
          ...validAdminData,
          firstName: '',
        })
      ).rejects.toThrow(/first name/i);

      await expect(
        provisionAdmin({
          ...validAdminData,
          lastName: '   ',
        })
      ).rejects.toThrow(/last name/i);
    });

    it('10. should handle concurrent provisioning races with exactly one winner', async () => {
      const invocation1 = provisionAdmin({
        email: 'admin1@example.com',
        password: 'AdminPassword1!',
        firstName: 'Admin',
        lastName: 'One',
      });

      const invocation2 = provisionAdmin({
        email: 'admin2@example.com',
        password: 'AdminPassword2!',
        firstName: 'Admin',
        lastName: 'Two',
      });

      const results = await Promise.allSettled([invocation1, invocation2]);

      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');

      expect(fulfilled.length).toBe(1);
      expect(rejected.length).toBe(1);

      const admins = await User.find({ role: ROLES.ADMIN });
      expect(admins.length).toBe(1);
    });

    it('11. should rollback transaction completely if an unexpected error occurs', async () => {
      // Pass invalid data that fails after lock creation or trigger a transaction failure
      // We test that if the service fails, neither User nor AdminBootstrap remains
      await expect(
        provisionAdmin({
          email: 'fail@example.com',
          password: 'validPassword123!',
          firstName: '', // will fail validation
          lastName: 'Admin',
        })
      ).rejects.toThrow();

      const lock = await AdminBootstrap.findById('initial_admin_lock');
      expect(lock).toBeNull();
      const users = await User.find({});
      expect(users.length).toBe(0);
    });
  });

  describe('seedAdmin CLI runner', () => {
    const getTestEnv = () => ({
      ...process.env,
      NODE_ENV: 'test',
      MONGODB_URI: process.env.MONGODB_URI,
      MONGODB_TEST_URI: process.env.MONGODB_URI,
    });

    it('12. CLI: should execute successfully when valid environment variables are provided', async () => {
      const env = {
        ...getTestEnv(),
        ADMIN_EMAIL: 'cli.admin@example.com',
        ADMIN_PASSWORD: 'CliAdminPassword123!',
        ADMIN_FIRST_NAME: 'CLI',
        ADMIN_LAST_NAME: 'Admin',
      };

      const { stdout, stderr } = await execFileAsync('node', [seedScriptPath], { env });

      expect(stderr).toBe('');
      expect(stdout).toContain('cli.admin@example.com');

      const admin = await User.findOne({ email: 'cli.admin@example.com' });
      expect(admin).toBeDefined();
      expect(admin.role).toBe(ROLES.ADMIN);
      expect(admin.status).toBe(USER_STATUS.ACTIVE);
    });

    it('13. CLI: should exit with code 1 when attempting to provision a second time', async () => {
      const env = {
        ...getTestEnv(),
        ADMIN_EMAIL: 'cli.admin@example.com',
        ADMIN_PASSWORD: 'CliAdminPassword123!',
        ADMIN_FIRST_NAME: 'CLI',
        ADMIN_LAST_NAME: 'Admin',
      };

      // First run succeeds
      await execFileAsync('node', [seedScriptPath], { env });

      // Second run must exit with code 1
      try {
        await execFileAsync('node', [seedScriptPath], { env });
        expect.unreachable('Second CLI run should have exited with code 1');
      } catch (error) {
        expect(error.code).toBe(1);
      }
    });

    it('14. CLI: should fail with exit code 1 in non-TTY mode when required variables are missing', async () => {
      const env = {
        ...getTestEnv(),
        ADMIN_EMAIL: 'cli.admin@example.com',
        // ADMIN_PASSWORD is missing
        ADMIN_FIRST_NAME: 'CLI',
        ADMIN_LAST_NAME: 'Admin',
      };

      try {
        await execFileAsync('node', [seedScriptPath], { env });
        expect.unreachable('CLI should have exited with code 1 due to missing password in non-TTY');
      } catch (error) {
        expect(error.code).toBe(1);
        const combinedOutput = (error.stdout || '') + (error.stderr || '');
        expect(combinedOutput).toMatch(/missing|required|ADMIN_PASSWORD/i);
      }
    });

    it('15. CLI: should never leak plaintext passwords or hashes to stdout or stderr', async () => {
      const sensitivePassword = 'SecretCliPassword123!';
      const env = {
        ...getTestEnv(),
        ADMIN_EMAIL: 'cli.leaktest@example.com',
        ADMIN_PASSWORD: sensitivePassword,
        ADMIN_FIRST_NAME: 'Leak',
        ADMIN_LAST_NAME: 'Tester',
      };

      const { stdout, stderr } = await execFileAsync('node', [seedScriptPath], { env });

      expect(stdout).not.toContain(sensitivePassword);
      expect(stdout).not.toContain('$argon2id$');
      expect(stderr).not.toContain(sensitivePassword);
      expect(stderr).not.toContain('$argon2id$');
    });
  });
});
