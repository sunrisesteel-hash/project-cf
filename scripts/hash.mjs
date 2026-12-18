// pemakaian: node scripts/hash.mjs PasswordBaru  -> tempel hasilnya ke kolom users.password_hash
import { pbkdf2Sync, randomBytes } from 'node:crypto';
const salt = randomBytes(8).toString('hex');
console.log(`${salt}$${pbkdf2Sync(process.argv[2], salt, 100000, 32, 'sha256').toString('hex')}`);
