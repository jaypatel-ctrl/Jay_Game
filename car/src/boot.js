// The saves are decrypted first, then the game starts.
import { Safe } from './safe.js';
Safe.open(['gaadi.']).then(() => import('./main.js'));
