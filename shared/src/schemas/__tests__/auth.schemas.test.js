import { describe, it, expect } from 'vitest';
import {
  registerSchema,
  requestRegisterOtpSchema,
  registerWithOtpSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  resetPasswordWithOtpSchema,
  ROLES,
} from '../../index.js';

describe('Auth Zod Schemas (@capacity-connect/shared)', () => {
  describe('registerSchema', () => {
    it('should validate a correct registration payload', () => {
      const validData = {
        email: 'Trainee.User@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        role: ROLES.TRAINEE,
      };

      const result = registerSchema.safeParse(validData);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('trainee.user@example.com'); // lowercased & trimmed
        expect(result.data.firstName).toBe('John');
        expect(result.data.lastName).toBe('Doe');
      }
    });

    it('should reject invalid emails', () => {
      const invalidData = {
        email: 'invalid-email',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        role: ROLES.TRAINEE,
      };

      const result = registerSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('should reject weak passwords lacking required character classes', () => {
      const weakPasswords = [
        'short1!',         // < 8 chars
        'alllowercase1!',  // no uppercase
        'ALLUPPERCASE1!',  // no lowercase
        'NoDigitsHere!',   // no digit
        'NoSpecialChar1',  // no special char
      ];

      for (const password of weakPasswords) {
        const result = registerSchema.safeParse({
          email: 'user@example.com',
          password,
          firstName: 'John',
          lastName: 'Doe',
          role: ROLES.TRAINEE,
        });
        expect(result.success).toBe(false);
      }
    });

    it('should reject invalid role options', () => {
      const result = registerSchema.safeParse({
        email: 'user@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        role: 'admin', // registerSchema allows trainee or trainer only
      });
      expect(result.success).toBe(false);
    });

    it('should reject unexpected extra fields (strict schema)', () => {
      const result = registerSchema.safeParse({
        email: 'user@example.com',
        password: 'Password123!',
        firstName: 'John',
        lastName: 'Doe',
        role: ROLES.TRAINEE,
        unknownField: 'malicious-data',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('loginSchema', () => {
    it('should validate and normalize a valid login payload', () => {
      const result = loginSchema.safeParse({
        email: 'User@Example.COM',
        password: 'any-password',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@example.com');
      }
    });

    it('should reject empty password', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: '',
      });
      expect(result.success).toBe(false);
    });

    it('should reject unexpected extra fields (strict schema)', () => {
      const result = loginSchema.safeParse({
        email: 'user@example.com',
        password: 'any-password',
        extraField: 'unexpected',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('forgotPasswordSchema', () => {
    it('should validate valid email and normalize it', () => {
      const result = forgotPasswordSchema.safeParse({
        email: 'USER@domain.com',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.email).toBe('user@domain.com');
      }
    });
  });

  describe('resetPasswordSchema', () => {
    it('should validate a valid reset password payload', () => {
      const result = resetPasswordSchema.safeParse({
        token: 'valid-reset-token-123',
        password: 'NewStrongPassword123!',
      });
      expect(result.success).toBe(true);
    });

    it('should reject missing token', () => {
      const result = resetPasswordSchema.safeParse({
        token: '',
        password: 'NewStrongPassword123!',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('OTP schemas', () => {
    it('validates requestRegisterOtpSchema, registerWithOtpSchema, and resetPasswordWithOtpSchema', () => {
      expect(requestRegisterOtpSchema.safeParse({ email: 'a@b.com' }).success).toBe(true);
      expect(
        registerWithOtpSchema.safeParse({
          email: 'a@b.com',
          password: 'Password123!',
          firstName: 'A',
          lastName: 'B',
          role: ROLES.TRAINEE,
          otp: '123456',
        }).success
      ).toBe(true);
      expect(
        resetPasswordWithOtpSchema.safeParse({
          email: 'a@b.com',
          otp: '654321',
          password: 'Password123!',
        }).success
      ).toBe(true);
    });
  });
});

