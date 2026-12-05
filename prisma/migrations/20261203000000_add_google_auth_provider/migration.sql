-- Add GOOGLE to AuthProvider enum for Google OAuth 2.0 logins
ALTER TYPE "AuthProvider" ADD VALUE IF NOT EXISTS 'GOOGLE';
