import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');

// Load server/.env first; dotenv does not overwrite already-set keys when checking root .env.
dotenv.config({ path: serverEnvPath });
dotenv.config({ path: rootEnvPath });
