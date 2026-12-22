/** `npm run ai:bilgi`: uygulamadaki bilgi yazılarından Agrovia AI'nın bilgi dosyasını üretir (supabase/functions/asistan/bilgi.json). */
import { writeFileSync } from 'node:fs';
import { bilgiUret } from '../../src/lib/asistanBilgi';

const B = bilgiUret();
const yol = 'supabase/functions/asistan/bilgi.json';
writeFileSync(yol, JSON.stringify(B, null, 1) + '\n');
console.log(`${yol}: ${B.length} yazı`);
