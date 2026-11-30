import { Pool } from "pg";

const DATABASE_URL_VARIABLES = Object.freeze({
    hospital: "HOSPITAL_DATABASE_URL",
    ecommerce: "ECOMMERCE_DATABASE_URL",
    company: "COMPANY_DATABASE_URL",
    university: "UNIVERSITY_DATABASE_URL",
});

const DATABASE_ALIASES = Object.freeze({
    HOSPITAL_DB: "hospital",
    ECOMMERCE_DB: "ecommerce",
    COMPANY_DB: "company",
    UNIVERSITY_DB: "university",
});

const pools = new Map();

export const normalizeDatabaseName = (databaseName) => {
    if (typeof databaseName !== "string") {
        throw new Error("A practice database name is required");
    }

    const name = databaseName.trim();
    const normalized = DATABASE_ALIASES[name.toUpperCase()] ?? name.toLowerCase();

    if (!DATABASE_URL_VARIABLES[normalized]) {
        throw new Error(`Unsupported practice database: ${databaseName}`);
    }

    return normalized;
};

export const getPracticeDatabasePool = (databaseName) => {
    const normalizedName = normalizeDatabaseName(databaseName);
    const existingPool = pools.get(normalizedName);
    if (existingPool) return existingPool;

    const environmentVariable = DATABASE_URL_VARIABLES[normalizedName];
    const connectionString = process.env[environmentVariable];
    if (!connectionString) {
        throw new Error(`${environmentVariable} is not configured`);
    }

    // The database user in the URL must be read-only. Validation alone is not
    // a security boundary for untrusted SQL.
    const pool = new Pool({
        connectionString,
        max: Number(process.env.PRACTICE_DATABASE_POOL_SIZE ?? 5),
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 5_000,
    });
    pools.set(normalizedName, pool);
    return pool;
};

export const closePracticeDatabasePools = async () => {
    await Promise.all([...pools.values()].map((pool) => pool.end()));
    pools.clear();
};

export const supportedPracticeDatabases = Object.freeze(Object.keys(DATABASE_URL_VARIABLES));
