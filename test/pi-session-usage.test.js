'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { context, threshold, reduction, cacheShare, percent, price, requestRate, breakdown } = require('../public/pi-session-usage');

test('threshold uses only confirmed settings and the selected reserve; the boundary itself is not exceeded', () => {
    const stats = { contextUsage: { tokens: 1000, contextWindow: 4000, percent: 25 }, webCompactionReserveTokens: 3000 };
    assert.equal(threshold(stats, false), ''); assert.equal(threshold(stats, undefined), '');
    assert.equal(threshold({ contextUsage: stats.contextUsage }, true), '');
    assert.equal(threshold({ ...stats, contextUsage: { tokens: null, percent: null, contextWindow: 4000 } }, true), '');
    assert.match(threshold(stats, true), /已到/);
    assert.match(threshold({ ...stats, webCompactionReserveTokens: 3001 }, true), /超过/);
    assert.match(threshold({ ...stats, webCompactionReserveTokens: 0 }, true), /3,000/);
});

test('cache share is weighted by input tokens, never by output, with a defined denominator', () => {
    const tokens = { input: 20, cacheRead: 60, cacheWrite: 20, output: 9000 };
    assert.equal(cacheShare(tokens), 60);
    assert.equal(cacheShare({ ...tokens, cacheRead: 0 }), 0);
    assert.equal(cacheShare({ input: 0, cacheRead: 0, cacheWrite: 0 }), null);
    for (const value of [null, -1, undefined, NaN, Infinity, '1', Number.MAX_SAFE_INTEGER])
        assert.equal(cacheShare({ ...tokens, cacheWrite: value }), null);
    assert.equal(percent(null), '--'); assert.equal(percent(.001), '<0.1%'); assert.equal(percent(99.99), '>99.9%');
    assert.equal(price(0), '$0'); assert.equal(price(0.000001), '<$0.0001'); assert.equal(price(null), '--');
});

test('remaining context and compaction estimate stay distinct, including zero and growth', () => {
    assert.equal(context({ tokens: 0, percent: 0, contextWindow: 4096 }).remaining, 4096);
    assert.equal(context({ tokens: 4300, percent: 105, contextWindow: 4096 }).remaining, 0);
    assert.equal(context({ tokens: null, percent: null, contextWindow: 4096 }).known, false);
    assert.equal(context({ tokens: 50, percent: 2 }).known, false);
    const result = { status: 'success', tokensBefore: 60000, estimatedTokensAfter: 4500 };
    assert.match(reduction(result), /55,500 tokens \(92.5%\)/);
    assert.match(reduction({ ...result, estimatedTokensAfter: 63000 }), /增加 3,000 tokens \(5%\)/);
    for (const patch of [{ status: 'cancelled' }, { tokensBefore: 0 }, { estimatedTokensAfter: null }, { tokensBefore: -1 }])
        assert.equal(reduction({ ...result, ...patch }), '');
});

test('new usage is optional on v1, preserves zero reports, and does not promote incomplete costs', () => {
    const stats = { version: 1, requests: 2, excludedRequests: 0, requestMs: 400, outputTokens: 40 };
    assert.equal(requestRate(stats), 100); assert.equal(breakdown(stats), null);
    const usage = { input: 10, cacheRead: 30, cacheWrite: 20, reportedRequests: 2, estimatedRequests: 0,
        unpricedRequests: 0, reportedUsd: 0, estimatedUsd: 0 };
    assert.equal(breakdown({ ...stats, usage }).cost, 0);
    assert.equal(breakdown({ ...stats, usage }).total, 100);
    assert.equal(breakdown({ ...stats, usage: { ...usage, reportedRequests: 0, unpricedRequests: 2 } }).cost, null);
    for (const patch of [{ reportedUsd: NaN }, { unpricedRequests: 1 }, { cacheRead: null }, { estimatedUsd: 1 }, { input: '2' }])
        assert.equal(breakdown({ ...stats, usage: { ...usage, ...patch } }), null);
    assert.equal(requestRate({ ...stats, requestMs: 0 }), null);
});
