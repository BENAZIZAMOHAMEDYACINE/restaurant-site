const crypto = require('node:crypto');

// Sans 0/O ni 1/I/L, pour qu'un code dicté au téléphone ne prête pas à confusion.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** Code de dossier lisible, ex. "RES-K7Q2M9". */
function newCode(prefix, length = 6) {
  let out = '';
  for (const b of crypto.randomBytes(length)) out += ALPHABET[b % ALPHABET.length];
  return `${prefix}-${out}`;
}

/** Insère avec un code unique, en réessayant en cas de collision (très rare). */
function insertWithCode(prefix, insert) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode(prefix);
    try {
      insert(code);
      return code;
    } catch (err) {
      if (!String(err.message).includes('UNIQUE')) throw err;
    }
  }
  throw new Error('Impossible de générer un code unique');
}

module.exports = { newCode, insertWithCode };
