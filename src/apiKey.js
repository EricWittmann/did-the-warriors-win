// Light obfuscation for the balldontlie API key so it doesn't appear as plain
// text in the published JavaScript. This is NOT security: the key is trivially
// recoverable from the bundle and is sent in clear in each API request's
// Authorization header. It only keeps it out of naive grep/secret scanners.

const SALT = 'did-the-warriors-win';

const xor = (text) =>
  Array.from(text, (ch, i) =>
    String.fromCharCode(ch.charCodeAt(0) ^ SALT.charCodeAt(i % SALT.length)),
  ).join('');

// Used at build time (vite.config.js).
export const encodeKey = (key) => btoa(xor(key)).split('').reverse().join('');

// Used at runtime.
export const decodeKey = (encoded) =>
  encoded ? xor(atob(encoded.split('').reverse().join(''))) : '';
