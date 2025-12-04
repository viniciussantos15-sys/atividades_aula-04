require('dotenv').config();

console.log('USER:', process.env.POSTGRES_USER);
console.log('PASS:', process.env.POSTGRES_PASSWORD);
console.log('DB:', process.env.POSTGRES_DB);