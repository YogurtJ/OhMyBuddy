const assert = require('node:assert/strict');

const columns = Array.from({ length: 18 }, (_, i) => `列${i + 1}`);
const sample = [
    '执行**`check`**命令，查**[使用说明](guide.md)**继续。',
    '参见 https://example.invalid/文档，然后继续。',
    '- [x] 已核对\n- [ ] 待复核',
    [columns.join('|'), columns.map((_, i) => [':---', ':---:', '---:'][i % 3]).join('|'), columns.join('|')].join('\n')
].join('\n\n');

async function checkSample(markdown) {
    await markdown.locator('table').waitFor();
    const facts = await markdown.evaluate(root => {
        const table = root.querySelector('table'), scroller = table.parentElement;
        return {
            bold: [...root.querySelectorAll('strong')].map(node => node.textContent),
            code: root.querySelector('strong code')?.textContent,
            link: root.querySelector('strong a')?.getAttribute('href'),
            bare: root.querySelector('a[href^="https:"]')?.getAttribute('href'),
            list: [...root.querySelectorAll('li')].map(node => node.textContent.trim()),
            align: [...table.tBodies[0].rows[0].cells].slice(0, 3).map(node => getComputedStyle(node).textAlign),
            width: root.clientWidth, overflow: root.scrollWidth - root.clientWidth,
            scrollable: getComputedStyle(scroller).overflowX === 'auto' && scroller.scrollWidth > scroller.clientWidth
        };
    });
    assert.deepEqual(facts.bold, ['check', '使用说明']);
    assert.equal(facts.code, 'check');
    assert.equal(facts.link, '#pi-file=guide.md');
    assert.equal(facts.bare, 'https://example.invalid/' + encodeURIComponent('文档'));
    assert.deepEqual(facts.list, ['☑ 已核对', '☐ 待复核']);
    assert.deepEqual(facts.align, ['left', 'center', 'right']);
    assert.ok(facts.width > 0 && facts.overflow <= 1, JSON.stringify(facts));
    if (facts.width < 360) assert.ok(facts.scrollable, JSON.stringify(facts));
}

module.exports = { sample, checkSample };
