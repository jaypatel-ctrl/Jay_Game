// The saves are decrypted first, then the game starts.
import { Safe } from './safe.js';
Safe.open(['kite3d']).then(() => import('./main.js'));
