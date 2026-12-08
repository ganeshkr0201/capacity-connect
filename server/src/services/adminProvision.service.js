import mongoose from 'mongoose';
import { z } from 'zod';
import { ROLES, USER_STATUS } from '@capacity-connect/shared';
import { User } from '../models/user.model.js';
import { AdminBootstrap } from '../models/adminBootstrap.model.js';
import { hashPassword } from './password.service.js';

const adminProvisionSchema = z
  .object({
    email: z
      .string({ required_error: 'Email is required' })
      .email('Invalid email address')
      .max(255, 'Email must be at most 255 characters')
      .transform((v) => v.toLowerCase().trim()),
    password: z
      .string({ required_error: 'Password is required' })
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[0-9]/, 'Password must contain at least one digit')
      .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character'),
    firstName: z
      .string({ required_error: 'First name is required' })
      .trim()
      .min(1, 'First name is required')
      .max(100, 'First name must be at most 100 characters'),
    lastName: z
      .string({ required_error: 'Last name is required' })
      .trim()
      .min(1, 'Last name is required')
      .max(100, 'Last name must be at most 100 characters'),
  })
  .strict();

export async function provisionAdmin(input) {
  // 1. Validate inputs
  const parseResult = adminProvisionSchema.safeParse(input);
  if (!parseResult.success) {
    const issue = parseResult.error.issues[0];
    throw new Error(`Validation failed: ${issue.message}`);
  }

  const { email, password, firstName, lastName } = parseResult.data;

  // 2. Hash password
  const passwordHash = await hashPassword(password);

  // 3. Start MongoDB session and transaction
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // 4. Check if bootstrap lock already exists
    const existingLock = await AdminBootstrap.findById('initial_admin_lock').session(session);
    if (existingLock) {
      throw new Error('Initial admin provisioning has already been provisioned on this deployment.');
    }

    // Attempt atomic lock insertion within transaction
    try {
      await AdminBootstrap.create(
        [
          {
            _id: 'initial_admin_lock',
            provisionedByEmail: email,
            provisionedAt: new Date(),
          },
        ],
        { session }
      );
    } catch (lockErr) {
      if (lockErr.code === 11000) {
        throw new Error('Initial admin provisioning has already been executed or is currently locked.');
      }
      throw lockErr;
    }

    // 5. Check whether an administrator already exists (any status)
    const existingAdmin = await User.findOne({ role: ROLES.ADMIN }).session(session);
    if (existingAdmin) {
      throw new Error('An administrator account already exists.');
    }

    // 6. Check whether the email already exists
    const existingUser = await User.findOne({ email }).session(session);
    if (existingUser) {
      throw new Error(`A user with email '${email}' already exists.`);
    }

    // 7. Create initial admin
    const [newAdmin] = await User.create(
      [
        {
          email,
          passwordHash,
          firstName,
          lastName,
          role: ROLES.ADMIN,
          status: USER_STATUS.ACTIVE,
        },
      ],
      { session }
    );

    // 8. Commit transaction
    await session.commitTransaction();

    // 9. Return sanitized user
    return newAdmin.toJSON();
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

