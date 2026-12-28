'use strict';

const { pathToFileURL } = require('node:url');

// Use the very same SQLite library as Hermes. On POSIX a second copy of SQLite
// can release the live index worker's process-wide locks when it closes a reader.
// Callers verify the canonical file first. mode=rw also forbids creating a new
// database if the verified file disappears before schema preparation.
function openProfileDatabase(file, { readOnly = true, busyTimeoutMs = 5000 } = {}) {
    if (!Number.isSafeInteger(busyTimeoutMs) || busyTimeoutMs < 0 || busyTimeoutMs > 0x7fffffff)
        throw new RangeError('Invalid profile database timeout');
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(readOnly ? file : pathToFileURL(file).href + '?mode=rw', { readOnly });
    try {
        db.exec(`PRAGMA busy_timeout = ${busyTimeoutMs}`);
        return db;
    } catch (error) {
        db.close();
        throw error;
    }
}

// node:sqlite exposes the SQLite result (including extended codes) as errcode.
function sqliteCode(error) {
    if (!Number.isInteger(error?.errcode)) return error?.code;
    return ({ 1: 'SQLITE_ERROR', 5: 'SQLITE_BUSY', 11: 'SQLITE_CORRUPT', 26: 'SQLITE_NOTADB' })[error.errcode & 255] || error.code;
}

module.exports = { openProfileDatabase, sqliteCode };
