import crypto from 'crypto';
import { writeFileSync, readFileSync } from 'fs';

const keys = ['NUXT_SESSION_PASSWORD', 'NUXT_APP_SECRET', 'HASHID_SALT'];

// Replaces the `KEY=` line, or appends it when the file doesn't have one yet
function setEnv(content, key, value) {
	const line = new RegExp(`^${key}=.*$`, 'm');

	if (line.test(content)) {
		return content.replace(line, `${key}=${value}`);
	}

	const separator = content === '' || content.endsWith('\n') ? '' : '\n';

	return `${content}${separator}${key}=${value}\n`;
}

function run() {
	let envContent = readFileSync('.env', 'utf-8');

	for (const key of keys) {
		const value = crypto.randomBytes(32).toString('base64');
		console.log(`Generate ${key}: ${value}`);
		envContent = setEnv(envContent, key, value);
	}

	writeFileSync('.env', envContent);

	process.exit(0);
}

run();
