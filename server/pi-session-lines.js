'use strict';

// Each read owns its buffer. Retain only the slices of a split line and
// enforce the byte budget before joining them. Decoding belongs to the caller.
function sessionLines(lineBytes, visit) {
    let parts = [], length = 0;
    function accept(part, complete) {
        length += part.length;
        if (length > lineBytes) throw new Error('line');
        if (!complete) {
            parts.push(part);
        } else if (!parts.length) {
            visit(part);
        } else {
            if (part.length) parts.push(part);
            visit(parts.length === 1 ? parts[0] : Buffer.concat(parts, length));
            parts = [];
        }
        if (complete) length = 0;
    }
    return {
        write(chunk) {
            let start = 0, end;
            while ((end = chunk.indexOf(10, start)) !== -1) {
                accept(chunk.subarray(start, end), true);
                start = end + 1;
            }
            if (start < chunk.length) accept(chunk.subarray(start), false);
        },
        finish() { if (length) accept(Buffer.alloc(0), true); }
    };
}
module.exports = { sessionLines };
