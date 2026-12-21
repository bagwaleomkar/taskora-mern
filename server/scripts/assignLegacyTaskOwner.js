/**
 * Safe migration helper for legacy tasks created before multi-user authentication.
 *
 * By default this script runs in DRY-RUN mode and reports any tasks missing an `owner`
 * field without modifying MongoDB. Pass `--email=<user@example.com> --apply` ONLY after
 * confirming which registered user should own those legacy records.
 *
 * Usage:
 *   node scripts/assignLegacyTaskOwner.js
 *   node scripts/assignLegacyTaskOwner.js --email=alice@example.com --apply
 */
require('dotenv').config();
const { connectDB, disconnectDB } = require('../config/db');
const { Task } = require('../models/Task');
const { User } = require('../models/User');

function getArg(name) {
  const prefix = `--${name}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length).trim() : '';
}

async function run() {
  const apply = process.argv.includes('--apply');
  const email = getArg('email').toLowerCase();

  await connectDB();

  const legacyFilter = {
    $or: [{ owner: { $exists: false } }, { owner: null }],
  };

  const legacyTasks = await Task.find(legacyFilter).select('_id title status createdAt');

  console.log(`[MIGRATION] Found ${legacyTasks.length} legacy task(s) without an owner.`);
  for (const task of legacyTasks) {
    console.log(`  - ${task._id} | "${task.title}" (${task.status})`);
  }

  if (legacyTasks.length === 0) {
    console.log('[MIGRATION] Nothing to migrate.');
    return;
  }

  if (!apply) {
    console.log(
      '\n[MIGRATION] Dry run complete. No records were modified.\n' +
        'To assign these tasks to a specific registered user, run:\n' +
        '  node scripts/assignLegacyTaskOwner.js --email=<registered-email> --apply'
    );
    return;
  }

  if (!email) {
    throw new Error('Please supply --email=<registered-email> when using --apply.');
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new Error(`No registered user found with email "${email}".`);
  }

  const result = await Task.updateMany(legacyFilter, {
    $set: { owner: user._id },
  });

  console.log(
    `[MIGRATION] Assigned ${result.modifiedCount} legacy task(s) to ${user.name} <${user.email}>.`
  );
}

run()
  .catch((err) => {
    console.error('[MIGRATION ERROR]', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
