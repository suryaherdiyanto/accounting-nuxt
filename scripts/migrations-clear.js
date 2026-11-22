import { readdirSync, rmSync, existsSync } from 'fs';
import { join, resolve } from 'path';

// Must match `out` in drizzle.config.ts
const MIGRATIONS_DIR = resolve('server/database/migrations');

function run() {
	if (!existsSync(MIGRATIONS_DIR)) {
		console.log(`Nothing to clear, ${MIGRATIONS_DIR} does not exist.`);
		return;
	}

	const folders = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
		.filter((entry) => entry.isDirectory());

	for (const folder of folders) {
		rmSync(join(MIGRATIONS_DIR, folder.name), { recursive: true, force: true });
		console.log(`Removed: ${folder.name}`);
	}

	console.log(`Cleared ${folders.length} migration folder(s).`);
}

run();
