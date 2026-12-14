'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');

// Only for directory-alias rejection tests. Never substitute a copy for a link.
module.exports = function directoryLink(target, link) {
    try { fs.symlinkSync(target, link, 'dir'); }
    catch (error) {
        if (process.platform !== 'win32' || error.code !== 'EPERM') throw error;
        fs.symlinkSync(target, link, 'junction');
    }
    assert.ok(fs.lstatSync(link).isSymbolicLink());
    assert.equal(fs.realpathSync(link), fs.realpathSync(target));
};
