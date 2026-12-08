#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import readline from 'readline';

// Safe .env loading without overriding existing process.env variables
if (typeof process.loadEnvFile === 'function') {
  const envPaths = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), 'server/.env'),
  ];
  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      try {
        process.loadEnvFile(envPath);
        break;
      } catch {
        // Safe to ignore if already loaded or unreadable
      }
    }
  }
}

// Dynamically import database and provisioning service after environment is loaded
const { connectDatabase, disconnectDatabase } = await import('../src/config/database.js');
const { provisionAdmin } = await import('../src/services/adminProvision.service.js');

function promptText(query) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    rl.question(query, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function promptMasked(query) {
  return new Promise((resolve, reject) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) {
      return reject(new Error('Cannot prompt for masked input in non-interactive environment'));
    }

    stdout.write(query);

    let password = '';
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const cleanup = () => {
      stdin.removeListener('data', onData);
      try {
        stdin.setRawMode(wasRaw || false);
      } catch {
        // Ignore if already reset
      }
      stdin.pause();
    };

    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\u0003') {
          // Ctrl+C (SIGINT)
          cleanup();
          stdout.write('\n');
          process.exit(130);
        } else if (char === '\r' || char === '\n') {
          // Enter
          cleanup();
          stdout.write('\n');
          resolve(password);
          return;
        } else if (char === '\u0008' || char === '\x7f') {
          // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            stdout.write('\b \b');
          }
        } else if (char.charCodeAt(0) >= 32) {
          // Printable character
          password += char;
          stdout.write('*');
        }
      }
    };

    stdin.on('data', onData);
  });
}

async function run() {
  let email = process.env.ADMIN_EMAIL;
  let password = process.env.ADMIN_PASSWORD;
  let firstName = process.env.ADMIN_FIRST_NAME;
  let lastName = process.env.ADMIN_LAST_NAME;

  if (!email || !password || !firstName || !lastName) {
    if (!process.stdin.isTTY) {
      const missing = [];
      if (!email) missing.push('ADMIN_EMAIL');
      if (!password) missing.push('ADMIN_PASSWORD');
      if (!firstName) missing.push('ADMIN_FIRST_NAME');
      if (!lastName) missing.push('ADMIN_LAST_NAME');
      console.error(`Error: Missing required environment variables in non-interactive mode: ${missing.join(', ')}`);
      process.exit(1);
    }

    console.log('=== Initial Administrator Provisioning ===');
    if (!email) email = await promptText('Admin Email: ');
    if (!firstName) firstName = await promptText('First Name: ');
    if (!lastName) lastName = await promptText('Last Name: ');
    if (!password) password = await promptMasked('Admin Password: ');
  }

  let exitCode = 0;
  try {
    await connectDatabase();
    const admin = await provisionAdmin({ email, password, firstName, lastName });
    console.log(`Administrator account provisioned successfully: ${admin.email}`);
  } catch (error) {
    console.error(`Provisioning failed: ${error.message}`);
    exitCode = 1;
  } finally {
    try {
      await disconnectDatabase();
    } catch {
      // Disconnection error should not mask original outcome
    }
    process.exit(exitCode);
  }
}

await run();

