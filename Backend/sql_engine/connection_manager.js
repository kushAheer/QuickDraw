import { Pool } from "pg";

const practiceDatabasePool = {
    hospital: new Pool({
        connectionString: process.env.HOSPITAL_DATABASE_URL,
    }),
    ecommerce: new Pool({
        connectionString: process.env.ECOMMERCE_DATABASE_URL,
    }),
}


export default practiceDatabasePool;