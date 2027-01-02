// A pool keeps several database connections open and reuses them.
import pg from "pg";

// return prices as numbers, and dates as "YYYY-MM-DD" text (what your frontend expects)
// 1700 = NUMERIC, 1082 = DATE (PostgreSQL type numbers).
pg.types.setTypeParser(1700, Number);
pg.types.setTypeParser(1082, (value) => value);

export default new pg.Pool({ connectionString: process.env.DATABASE_URL });