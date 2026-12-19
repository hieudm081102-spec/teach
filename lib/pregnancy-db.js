import "server-only";
import pg from "pg";

const { Pool } = pg;
const globalForPregnancyDB = globalThis;

// Cột kiểu DATE (OID 1082) được trả về nguyên dạng chuỗi "YYYY-MM-DD".
// Nếu để pg tự đổi sang đối tượng Date theo múi giờ của máy chủ, ngày có thể
// bị lệch 1 ngày (ví dụ chạy ở Việt Nam UTC+7), làm sai tuổi thai.
const DATE_OID = 1082;
const pregnancyTypes = {
  getTypeParser(oid, format) {
    if (oid === DATE_OID) return (value) => value;
    return pg.types.getTypeParser(oid, format);
  },
};

function getPregnancyPool() {
  if (!process.env.PREGNANCY_DATABASE_URL) {
    throw new Error("Thiếu biến môi trường PREGNANCY_DATABASE_URL.");
  }

  globalForPregnancyDB.pregnancyPool ??= new Pool({
    connectionString: process.env.PREGNANCY_DATABASE_URL,
    types: pregnancyTypes,
    ssl: { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  });

  return globalForPregnancyDB.pregnancyPool;
}

export async function pregnancyQuery(text, params = []) {
  return getPregnancyPool().query(text, params);
}
