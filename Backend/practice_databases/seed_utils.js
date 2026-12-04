import { readFileSync } from "node:fs";
import pg from "pg";

// Small deterministic PRNG so every run produces the same practice data.
export const createRandom = (seed) => {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let value = state;
		value = Math.imul(value ^ (value >>> 15), value | 1);
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
	};
};

export const createSeedingHelpers = (random) => {
	const float = (min, max) => min + random() * (max - min);
	const int = (min, max) => Math.floor(min + random() * (max - min + 1));
	const pick = (items) => items[int(0, items.length - 1)];
	const chance = (probability) => random() < probability;
	const sample = (items, count) => {
		const pool = [...items];
		const picked = [];
		const size = Math.min(count, pool.length);
		for (let index = 0; index < size; index += 1)
			picked.push(pool.splice(int(0, pool.length - 1), 1)[0]);
		return picked;
	};
	const weighted = (pairs) => {
		const total = pairs.reduce((sum, [, weight]) => sum + weight, 0);
		let roll = random() * total;
		for (const [value, weight] of pairs) {
			roll -= weight;
			if (roll <= 0) return value;
		}
		return pairs[pairs.length - 1][0];
	};
	const money = (min, max) => Math.round(float(min, max) * 100) / 100;
	const addDays = (date, days) => new Date(date.getTime() + days * 86_400_000);
	const capNow = (date, now) => (date > now ? now : date);

	return { float, int, pick, chance, sample, weighted, money, addDays, capNow };
};

const databaseNameFrom = (connectionString) => {
	const name = decodeURIComponent(new URL(connectionString).pathname.replace(/^\//, ""));
	if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name))
		throw new Error(`Invalid practice database name: ${name}`);
	return name;
};

// Creates the practice database when it does not exist yet, then connects to it.
export const connectPracticeDatabase = async (environmentVariable) => {
	const connectionString = process.env[environmentVariable];
	if (!connectionString)
		throw new Error(`${environmentVariable} is not configured`);

	const database = databaseNameFrom(connectionString);
	const adminUrl = new URL(connectionString);
	adminUrl.pathname = "/postgres";

	const admin = new pg.Client({ connectionString: adminUrl.toString() });
	await admin.connect();
	try {
		const { rowCount } = await admin.query(
			"SELECT 1 FROM pg_database WHERE datname = $1",
			[database],
		);
		if (!rowCount) {
			await admin.query(`CREATE DATABASE "${database}"`);
			console.log(`Created practice database "${database}"`);
		}
	} finally {
		await admin.end();
	}

	const client = new pg.Client({ connectionString });
	await client.connect();
	return { client, database };
};

// The practice databases are disposable: rebuild the public schema from scratch.
export const resetAndApplySchema = async (client, schemaPath) => {
	await client.query("DROP SCHEMA IF EXISTS public CASCADE");
	await client.query("CREATE SCHEMA public");
	await client.query(readFileSync(schemaPath, "utf8"));
};

export const insertObjects = async (client, table, rows, chunkSize = 400) => {
	if (!rows.length) return;
	const columns = Object.keys(rows[0]);
	const values = rows.map((row) => columns.map((column) => row[column] ?? null));

	for (let start = 0; start < values.length; start += chunkSize) {
		const chunk = values.slice(start, start + chunkSize);
		const parameters = [];
		const tuples = chunk.map(
			(row) =>
				`(${row
					.map((value) => {
						parameters.push(value);
						return `$${parameters.length}`;
					})
					.join(", ")})`,
		);
		await client.query(
			`INSERT INTO "${table}" (${columns
				.map((column) => `"${column}"`)
				.join(", ")}) VALUES ${tuples.join(", ")}`,
			parameters,
		);
	}

	console.log(`  ${table.padEnd(24)} ${rows.length}`);
};

// Rows are inserted with explicit ids so relational references stay readable.
export const syncSequences = async (client, tables) => {
	for (const table of tables)
		await client.query(
			`SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1))`,
		);
};
