'use strict';

// Hermes exposes transaction(fn) with deferred BEGIN and nested savepoints.
// Reserve the writer before reading the revision or the source mapping. The
// driver's nested transactions (e.g. indexSession) then use their savepoints.
function immediate(db, operation) {
    db.exec('BEGIN IMMEDIATE');
    try {
        const result = operation();
        if (typeof result?.then === 'function') throw new TypeError('Profile index transactions must be synchronous');
        db.exec('COMMIT');
        return result;
    } catch (error) {
        try { db.exec('ROLLBACK'); } catch { /* SQLite may already have rolled back. */ }
        throw error;
    }
}

module.exports = { immediate };
