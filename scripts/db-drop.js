import 'dotenv/config';
import pg from 'pg';

// Uses the same env switch as server/database/index.ts (NODE_ENV=test -> PG_TEST_*)
const isTest = process.env.NODE_ENV === 'test';
const env = (name) => process.env[isTest ? `PG_TEST_${name}` : `PG_${name}`];

async function run() {
	if (process.env.NODE_ENV === 'production') {
		console.error('Refusing to drop tables when NODE_ENV=production.');
		process.exit(1);
	}

	const client = new pg.Client({
		host: env('HOST'),
		port: Number(env('PORT')) || 5432,
		user: env('USER'),
		password: env('PASSWORD'),
		database: env('DB'),
	});

	await client.connect();
	console.log(`Connected to ${env('DB')}@${env('HOST')}:${env('PORT')}`);

	try {
		await client.query('BEGIN');

		// All tables in the public schema
		const tables = await client.query(
			`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
		);
		for (const { tablename } of tables.rows) {
			await client.query(`DROP TABLE IF EXISTS "public"."${tablename}" CASCADE`);
			console.log(`Dropped table: public.${tablename}`);
		}

		// Enum types are not removed with their tables, and would break re-running migrations
		const enums = await client.query(
			`SELECT t.typname
			 FROM pg_type t
			 JOIN pg_namespace n ON n.oid = t.typnamespace
			 WHERE n.nspname = 'public' AND t.typtype = 'e'`
		);
		for (const { typname } of enums.rows) {
			await client.query(`DROP TYPE IF EXISTS "public"."${typname}" CASCADE`);
			console.log(`Dropped type: public.${typname}`);
		}

		// Drizzle migration history (drizzle.__drizzle_migrations)
		await client.query('DROP SCHEMA IF EXISTS "drizzle" CASCADE');
		console.log('Dropped schema: drizzle');

		await client.query('COMMIT');
		console.log('Done.');
	} catch (error) {
		await client.query('ROLLBACK');
		console.error('Failed, rolled back:', error);
		process.exitCode = 1;
	} finally {
		await client.end();
	}
}

run();
