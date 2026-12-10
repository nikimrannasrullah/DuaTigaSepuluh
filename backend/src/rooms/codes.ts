import crypto from 'node:crypto';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '@dts/shared';

/** Words we never want shown as a room code on a TV. */
const BLOCKLIST = ['FUCK', 'SHIT', 'CUNT', 'DICK', 'COCK', 'PISS', 'SLUT', 'TWAT', 'WANK', 'PUKI', 'BABI', 'NAZI', 'KKKK', 'FAGS', 'PORN', 'SEXY', 'ANUS', 'TITS', 'BUTT'];

export function generateRoomCode(isTaken: (code: string) => boolean): string {
  for (let attempt = 0; attempt < 1000; attempt++) {
    let code = '';
    for (let i = 0; i < ROOM_CODE_LENGTH; i++) code += ROOM_CODE_ALPHABET[crypto.randomInt(ROOM_CODE_ALPHABET.length)];
    if (!BLOCKLIST.includes(code) && !isTaken(code)) return code;
  }
  throw new Error('Could not allocate a room code');
}
