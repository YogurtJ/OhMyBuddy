// Only catalog-owned geometry enters SVG. User recipes contain versioned part IDs, never markup.
(() => {
    const ns = 'http://www.w3.org/2000/svg';
    const t = (text, ...args) => globalThis.PiI18n?.t?.(text, ...args) || text;
    const catalog = () => globalThis.PiAvatarPresets;
    const readMotion = () => { try { return localStorage.getItem('ohmybuddy-avatar-motion') !== 'off'; } catch { return true; } };
    const syncMotion = () => { document.documentElement.dataset.avatarMotion = readMotion() ? 'on' : 'off'; };
    syncMotion();
    window.addEventListener('storage', event => { if (event.key === 'ohmybuddy-avatar-motion' || event.key === null) syncMotion(); });
    const svgNode = (name, attrs = {}, children = []) => {
        const node = document.createElementNS(ns, name);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
        node.append(...children);
        return node;
    };
    const group = (cls, attrs = {}, children = []) => svgNode('g', { class: cls, ...attrs }, children);
    const stop = (offset, attrs = {}) => svgNode('stop', { offset, ...attrs });
    const el = (tag, cls, text) => { const node = document.createElement(tag); if (cls) node.className = cls; if (text) node.textContent = text; return node; };
    const icon = name => { const node = el('i', `fa-solid ${name}`); node.setAttribute('aria-hidden', 'true'); return node; };
    const button = (label, cls = 'pi-avatar-control', glyph) => {
        const node = el('button', cls); node.type = 'button';
        if (glyph) node.append(icon(glyph));
        if (label) node.append(el('span', '', label));
        return node;
    };
    const dark = hex => { const [r, g, b] = [1, 3, 5].map(index => parseInt(hex.slice(index, index + 2), 16)); return r * .299 + g * .587 + b * .114 < 150; };
    let serial = 0;

    const STAR = 'M0-10Q1.6-1.6 10 0Q1.6 1.6 0 10Q-1.6 1.6-10 0Q-1.6-1.6 0-10Z';
    const MINI_STAR = 'M0-4.2Q.7-.7 4.2 0Q.7.7 0 4.2Q-.7.7-4.2 0Q-.7-.7 0-4.2Z';
    const HEART = 'M0 5.8C-7.8-.8-8-8.8-3.3-8.8C-1-8.8 0-6.8 0-5.6C0-6.8 1-8.8 3.3-8.8C8-8.8 7.8-.8 0 5.8Z';

    // One eye is a group so blinking squashes the iris and its highlights together.
    function eye(kind, cx) {
        const iris = (name, attrs) => svgNode(name, { class: 'avatar-iris', ...attrs });
        const glint = (x, y, r, cls = 'avatar-glint') => svgNode('circle', { class: cls, cx: cx + x, cy: y, r });
        const parts = kind === 'dot' ? [iris('circle', { cx, cy: 0, r: 6.6 }), glint(-2.2, -2.4, 2.2), glint(2.1, 2.3, 1.05, 'avatar-glint is-soft')]
            : kind === 'oval' ? [iris('ellipse', { cx, cy: 0, rx: 6.2, ry: 9 }), glint(-1.9, -3.5, 2.3), glint(1.8, 3.2, 1.05, 'avatar-glint is-soft')]
            : kind === 'display' ? [svgNode('rect', { class: 'avatar-display-glow', x: cx - 9, y: -5.8, width: 18, height: 11.6, rx: 5.5 }),
                iris('rect', { x: cx - 7.5, y: -4.1, width: 15, height: 8.2, rx: 3.6 }),
                svgNode('rect', { class: 'avatar-glint is-soft', x: cx - 4.5, y: -2.6, width: 9, height: 1.7, rx: .85 })]
            : kind === 'sparkle' ? [iris('circle', { cx, cy: 0, r: 9.1 }),
                svgNode('path', { class: 'avatar-eye-sheen', d: `M${cx - 5.2} 4.2A6.5 6.5 0 0 0 ${cx + 5.2} 4.2A7.8 5.2 0 0 1 ${cx - 5.2} 4.2Z` }),
                svgNode('ellipse', { class: 'avatar-glint', cx: cx - 2.9, cy: -3.2, rx: 3.2, ry: 2.7, transform: `rotate(-20 ${cx - 2.9} -3.2)` }),
                svgNode('path', { class: 'avatar-glint', d: MINI_STAR, transform: `translate(${cx + 3.4} 3.3) scale(.62)` })]
            : kind === 'wide' ? [svgNode('circle', { class: 'avatar-sclera', cx, cy: 0, r: 9.4 }),
                group('avatar-pupil-wrap', {}, [svgNode('circle', { class: 'avatar-pupil', cx: cx + .2, cy: .6, r: 5.7 }), glint(-1.7, -1.8, 2.1), glint(1.9, 2.1, .95, 'avatar-glint is-soft')])]
            : kind === 'joy' ? [svgNode('path', { class: 'avatar-line', d: `M${cx - 7.8} 3.2Q${cx} -9.2 ${cx + 7.8} 3.2` })]
            : kind === 'sleepy' ? [iris('path', { d: `M${cx - 7.1} -2.2H${cx + 7.1}A7.4 7.4 0 1 1 ${cx - 7.1} -2.2Z` }),
                glint(-2.1, 1.5, 1.8), svgNode('path', { class: 'avatar-line is-lid', d: `M${cx - 9.4} -2.1Q${cx} -3.6 ${cx + 9.4} -2.1` })]
            : [iris('rect', { x: cx - 4.3, y: -10, width: 8.6, height: 20, rx: 4.3 }), glint(-1.3, -5, 1.65, 'avatar-glint is-subtle')];
        return group('avatar-eye', {}, parts);
    }
    function mouth(kind, cls = 'avatar-mouth') {
        if (kind === 'smile') return svgNode('path', { class: `${cls} avatar-line is-mouth`, d: 'M-5 11.2Q0 16.4 5 11.2' });
        if (kind === 'grin') return svgNode('path', { class: `${cls} avatar-line is-mouth`, d: 'M-8.8 10.2Q0 19.6 8.8 10.2' });
        if (kind === 'cat') return svgNode('path', { class: `${cls} avatar-line is-mouth`, d: 'M-8.4 11Q-4.2 16.4 0 11.6Q4.2 16.4 8.4 11' });
        if (kind === 'tiny') return svgNode('ellipse', { class: `${cls} avatar-iris`, cx: 0, cy: 13.6, rx: 2.8, ry: 3.2 });
        if (kind === 'frown') return svgNode('path', { class: `${cls} avatar-line is-mouth`, d: 'M-7 14.5Q-3.5 11.2 0 14.5Q3.5 17.6 7 14.2' });
        if (kind === 'open') return group(cls, {}, [svgNode('path', { class: 'avatar-iris', d: 'M-7.8 10H7.8Q7.8 20.6 0 20.6Q-7.8 20.6-7.8 10Z' }),
            svgNode('ellipse', { class: 'avatar-tongue', cx: 0, cy: 17.8, rx: 4.3, ry: 2.5 }),
            svgNode('path', { class: 'avatar-mouth-glint', d: 'M-4.8 11.7H4.8' })]);
        return null;
    }
    function ears(kind, shape, bodyFill) {
        return shape.ears.map(([x, y, tilt], index) => {
            const parts = kind === 'cat' ? [svgNode('path', { class: 'avatar-ear', fill: bodyFill, d: 'M-14.5 12C-15.5-2-7.5-17.5 0-21C7.5-17.5 15.5-2 14.5 12Z' }),
                    svgNode('path', { class: 'avatar-ear-inner', d: 'M-7.5 9C-8-1-3.8-10.5 0-13.2C3.8-10.5 8-1 7.5 9Z' })]
                : kind === 'bear' ? [svgNode('circle', { class: 'avatar-ear', fill: bodyFill, cx: 0, cy: -6, r: 13.5 }),
                    svgNode('circle', { class: 'avatar-ear-shade', cx: 0, cy: -5.2, r: 6.9 })]
                : [svgNode('ellipse', { class: 'avatar-ear', fill: bodyFill, cx: 0, cy: -17, rx: 8.6, ry: 20.5 }),
                    svgNode('ellipse', { class: 'avatar-ear-inner', cx: 0, cy: -17, rx: 4.1, ry: 13.5 })];
            // A slight asymmetric ear angle gives bunny ears playful character while keeping both inside the frame.
            const angle = kind === 'bunny' ? (index ? tilt * .56 + 6 : tilt * .36) : tilt;
            return group(`avatar-decoration is-${kind}`, { transform: `translate(${x} ${y}) rotate(${angle})` }, parts);
        });
    }
    function vector(avatar, options = {}) {
        const design = catalog()?.resolve(avatar);
        if (!design) return null;
        const { recipe, shape } = design, [fx, fy, fs] = shape.face, [left, right] = shape.wide, [crownX, crownY] = shape.crown;
        const id = `pi-avatar-${++serial}`, middle = (left + right) / 2, decoration = recipe.decoration;
        const crop = options.focus === 'face' ? `${fx - 38 * fs} ${fy - 28 * fs} ${76 * fs} ${76 * fs}`
            : options.pad ? '-8 -10 176 176' : '0 0 160 160';
        const svg = svgNode('svg', { viewBox: crop, 'aria-hidden': 'true', class: `pi-preset-svg${options.focus ? ' is-cropped' : ''}` });
        if (avatar.kind === 'preset') svg.dataset.preset = avatar.id;
        else svg.dataset.composed = String(recipe.version);
        svg.dataset.shape = shape.id;
        const pupil = (eyes, body) => dark(eyes) ? eyes : body;
        for (const [key, value] of Object.entries({ body: design.body, hi: design.hi, deep: design.deep, rim: design.rim, eyes: design.eyes, pupil: pupil(design.eyes, design.body),
            'dark-body': design.darkBody, 'dark-hi': design.darkHi, 'dark-deep': design.darkDeep, 'dark-rim': design.darkRim, 'dark-eyes': design.darkEyes, 'dark-pupil': pupil(design.darkEyes, design.darkBody) }))
            svg.style.setProperty(`--avatar-${key}`, value);
        if (dark(design.body)) svg.dataset.tone = 'dark';
        svg.style.setProperty('--avatar-breathe-x', String(1 + .018 * shape.squash));
        svg.style.setProperty('--avatar-breathe-y', String(1 - .022 * shape.squash));
        svg.style.setProperty('--avatar-base', `${shape.base}px`);
        const floating = !shape.feet;
        if (floating) svg.dataset.floating = '';
        const defs = svgNode('defs', {}, [
            svgNode('clipPath', { id: `${id}-clip` }, [svgNode('path', { d: design.path })]),
            svgNode('radialGradient', { id: `${id}-body`, cx: '34%', cy: '24%', r: '78%', fx: '30%', fy: '20%' }, [
                stop('0%', { class: 'avatar-stop-hi' }), stop('54%', { class: 'avatar-stop-body' }), stop('100%', { class: 'avatar-stop-deep' })]),
            svgNode('linearGradient', { id: `${id}-shade`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
                stop('0%', { class: 'avatar-stop-deep', 'stop-opacity': '0' }), stop('64%', { class: 'avatar-stop-deep', 'stop-opacity': '0' }),
                stop('92%', { class: 'avatar-stop-deep', 'stop-opacity': '0.26' }), stop('100%', { class: 'avatar-stop-hi', 'stop-opacity': '0.22' })]),
            svgNode('radialGradient', { id: `${id}-shadow`, cx: '50%', cy: '50%', r: '50%' }, [
                stop('0%', { class: 'avatar-stop-shadow', 'stop-opacity': '1' }), stop('62%', { class: 'avatar-stop-shadow', 'stop-opacity': '0.42' }),
                stop('100%', { class: 'avatar-stop-shadow', 'stop-opacity': '0' })]),
            svgNode('radialGradient', { id: `${id}-blush`, cx: '50%', cy: '50%', r: '50%' }, [
                stop('0%', { 'stop-color': '#ff6b8b', 'stop-opacity': '0.62' }), stop('56%', { 'stop-color': '#ff6b8b', 'stop-opacity': '0.24' }),
                stop('100%', { 'stop-color': '#ff6b8b', 'stop-opacity': '0' })])
        ]);
        if (decoration === 'crown') defs.append(svgNode('linearGradient', { id: `${id}-gold`, x1: '0', y1: '0', x2: '0', y2: '1' }, [
            stop('0%', { 'stop-color': '#ffec94' }), stop('55%', { 'stop-color': '#ffc940' }), stop('100%', { 'stop-color': '#ea9a1c' })]));
        svg.append(defs);
        const bodyFill = `url(#${id}-body)`;
        svg.append(svgNode('ellipse', { class: 'avatar-shadow', fill: `url(#${id}-shadow)`, cx: middle, cy: shape.base + (floating ? 9 : 6.5),
            rx: (right - left) * (floating ? .34 : .42), ry: floating ? 5 : 6.8 }));
        const back = group('avatar-back'), front = group('avatar-front');
        if (['cat', 'bear', 'bunny'].includes(decoration)) back.append(...ears(decoration, shape, bodyFill));
        if (decoration === 'headphones') {
            // Solve symmetric cubic Bézier control y so the curve apex always hovers cleanly above the crown inside 0..160.
            const y0 = fy - 10, apex = Math.max(8, crownY - 12), cy = Math.round(((apex - .25 * y0) / .75) * 10) / 10;
            back.append(group('avatar-band-wrap', {}, [
                svgNode('path', { class: 'avatar-band', d: `M${left - 1} ${y0}C${left - 4} ${cy} ${right + 4} ${cy} ${right + 1} ${y0}` }),
                svgNode('path', { class: 'avatar-band-pad', d: `M${middle - 18} ${apex + 2.8}Q${middle} ${apex - 1.2} ${middle + 18} ${apex + 2.8}` })]));
        }
        shape.arms.forEach(([x, y], index) => {
            const side = index ? 1 : -1;
            const arm = group(`avatar-arm ${index ? 'is-right' : 'is-left'}`, {}, [
                svgNode('ellipse', { fill: bodyFill, cx: x, cy: y + 7.5, rx: 6.4, ry: 10.6, transform: `rotate(${side * -30} ${x} ${y})` })]);
            arm.style.transformOrigin = `${x}px ${y}px`; arm.style.setProperty('--side', String(side)); back.append(arm);
        });
        for (const x of shape.feet || []) back.append(svgNode('ellipse', { class: 'avatar-foot', cx: x, cy: shape.base - .5, rx: 10.8, ry: 6.4 }));
        const [shineX, shineY, shineTilt] = shape.shine;
        const body = group('avatar-skin', { 'clip-path': `url(#${id}-clip)` }, [
            svgNode('path', { class: 'avatar-body', fill: bodyFill, d: design.path }),
            svgNode('path', { class: 'avatar-belly-shade', fill: `url(#${id}-shade)`, d: design.path }),
            group('avatar-shine', { transform: `translate(${shineX} ${shineY}) rotate(${shineTilt})` }, [
                svgNode('ellipse', { cx: 0, cy: 0, rx: 10.2, ry: 4.5 }), svgNode('circle', { cx: -14.8, cy: 2.2, r: 2.3 })])]);
        const rim = svgNode('path', { class: 'avatar-rim', d: design.path });
        const face = group('avatar-face', { transform: `translate(${fx} ${fy}) scale(${fs})` });
        const look = group('avatar-look'), normal = group('avatar-normal', {}, [eye(recipe.eyes, -16), eye(recipe.eyes, 16)]);
        look.append(normal);
        for (const [name, d] of [['happy', 'M-23.5 3.2Q-16-9.2-8.5 3.2M8.5 3.2Q16-9.2 23.5 3.2'], ['closed', 'M-23.5 0Q-16 7.4-8.5 0M8.5 0Q16 7.4 23.5 0'], ['sad', 'M-22.5-5.2Q-14 0-22.5 5.2M22.5-5.2Q14 0 22.5 5.2']])
            look.append(svgNode('path', { class: `avatar-${name} avatar-line`, d }));
        for (const cx of [-27, 27]) look.append(svgNode('ellipse', { class: `avatar-blush${decoration === 'blush' ? ' is-on' : ''}`, fill: `url(#${id}-blush)`, cx, cy: 10.2, rx: 9.2, ry: 5.8 }));
        if (decoration === 'blush') look.append(svgNode('path', { class: 'avatar-blush-ticks', d: 'M-30 11.8L-27.5 8.6M-25.5 11.8L-23 8.6M23 11.8L25.5 8.6M27.5 11.8L30 8.6' }));
        if (recipe.mouth !== 'none') look.append(mouth(recipe.mouth), mouth('open', 'avatar-mouth-open'), mouth('frown', 'avatar-mouth-frown'), mouth('tiny', 'avatar-mouth-o'));
        if (decoration === 'glasses') look.append(group('avatar-glasses', {}, [
            svgNode('circle', { class: 'avatar-lens', cx: -16, cy: 0, r: 12.2 }), svgNode('circle', { class: 'avatar-lens', cx: 16, cy: 0, r: 12.2 }),
            svgNode('path', { class: 'avatar-lens-glint', d: 'M-22.5-4.5L-16.5 1.5M-18.5-6.5L-15-3M9.5-4.5L15.5 1.5M13.5-6.5L17-3' }),
            svgNode('path', { class: 'avatar-glasses-bridge', d: 'M-3.8-1.4Q0-4.4 3.8-1.4' })]));
        face.append(group('avatar-gaze', {}, [look]));
        if (decoration === 'sprout') front.append(group('avatar-decoration is-sprout', { transform: `translate(${crownX} ${crownY})` }, [
            group('avatar-sway', {}, [svgNode('path', { class: 'avatar-stem', d: 'M0 5Q-1.5-3 0-10' }),
                svgNode('path', { class: 'avatar-leaf', d: 'M0-6.5C-4.5-17-16-18-20-13.5C-15.5-6-6.5-3 0-6.5Z' }),
                svgNode('path', { class: 'avatar-leaf is-far', d: 'M0-8.5C3.5-19.5 15-22.5 20-19C16.5-11 8.5-6 0-8.5Z' }),
                svgNode('path', { class: 'avatar-vein', d: 'M-2-7.5Q-10-12-15.5-12.5M2-9.5Q10-15 15.5-16.5' })])]));
        else if (decoration === 'antenna') front.append(group('avatar-decoration is-antenna', { transform: `translate(${crownX} ${crownY})` }, [
            svgNode('path', { class: 'avatar-antenna-base', d: 'M-7.5 3.5Q0-3 7.5 3.5Z' }),
            group('avatar-sway', {}, [svgNode('path', { class: 'avatar-antenna', d: 'M0 2V-14' }),
                svgNode('circle', { class: 'avatar-antenna-glow', cx: 0, cy: -18.5, r: 9.8 }),
                svgNode('circle', { class: 'avatar-antenna-tip', cx: 0, cy: -18.5, r: 6.4 }),
                svgNode('circle', { class: 'avatar-antenna-glint', cx: -2.1, cy: -20.8, r: 2 })])]));
        else if (decoration === 'crown') front.append(group('avatar-decoration is-crown', { transform: `translate(${crownX} ${crownY + 8}) scale(1.12)` }, [
            svgNode('path', { class: 'avatar-gold', fill: `url(#${id}-gold)`, d: 'M-17 2.5L-19-12L-9-5L0-16.5L9-5L19-12L17 2.5Q0 5.2-17 2.5Z' }),
            ...[[-19, -13.5, 2.3], [0, -18, 2.7], [19, -13.5, 2.3]].map(([cx, cy, r]) => svgNode('circle', { class: 'avatar-gold-pearl', cx, cy, r })),
            svgNode('circle', { class: 'avatar-gem', cx: 0, cy: -4.2, r: 2.6 }), svgNode('circle', { class: 'avatar-gem is-cool', cx: -10.2, cy: -2.2, r: 1.8 }),
            svgNode('circle', { class: 'avatar-gem is-cool', cx: 10.2, cy: -2.2, r: 1.8 }), svgNode('circle', { class: 'avatar-glint', cx: -.8, cy: -5, r: .8 })]));
        else if (decoration === 'halo') front.append(group('avatar-decoration is-halo', {}, [
            group('avatar-halo-bob', {}, [svgNode('ellipse', { class: 'avatar-halo-glow', cx: crownX, cy: crownY - 11, rx: 22, ry: 6.4 }),
                svgNode('ellipse', { class: 'avatar-halo', cx: crownX, cy: crownY - 11, rx: 21, ry: 5.8 })])]));
        else if (decoration === 'bow') { const [x, y, tilt] = shape.ears[1]; front.append(group('avatar-decoration is-bow', { transform: `translate(${x - 4} ${y + 6}) rotate(${tilt * .65}) scale(1.18)` }, [
            svgNode('path', { class: 'avatar-ribbon-tail', d: 'M-2 2L-8 14L-1 10.5M2 2L8 14L1 10.5' }),
            svgNode('path', { class: 'avatar-ribbon', d: 'M0 0C-6-11.5-18.5-12-19.5-2.8C-19.5 5.2-8 6.8 0 0ZM0 0C6-11.5 18.5-12 19.5-2.8C19.5 5.2 8 6.8 0 0Z' }),
            svgNode('path', { class: 'avatar-ribbon-fold', d: 'M-4.5-.5L-11-2M4.5-.5L11-2' }),
            svgNode('circle', { class: 'avatar-ribbon-knot', cx: 0, cy: 0, r: 4.8 })])); }
        else if (decoration === 'flower') { const [x, y] = shape.ears[0]; front.append(group('avatar-decoration is-flower', { transform: `translate(${x + 3} ${y + 6})` }, [
            svgNode('ellipse', { class: 'avatar-leaf', cx: -8.5, cy: 7, rx: 6.5, ry: 3.4, transform: 'rotate(-34 -8.5 7)' }),
            ...[0, 72, 144, 216, 288].map(angle => svgNode('ellipse', { class: 'avatar-petal', cx: 0, cy: -8, rx: 5.2, ry: 6.6, transform: `rotate(${angle})` })),
            svgNode('circle', { class: 'avatar-pollen', cx: 0, cy: 0, r: 4.8 }), svgNode('circle', { class: 'avatar-glint', cx: -1.4, cy: -1.5, r: 1.4 })])); }
        else if (decoration === 'headphones') for (const [x, side] of [[left, -1], [right, 1]]) front.append(group('avatar-decoration is-headphones', {}, [
            svgNode('rect', { class: 'avatar-cup-pad', x: x - 5 + side * -2.2, y: fy - 22, width: 10, height: 28, rx: 5 }),
            svgNode('rect', { class: 'avatar-cup', x: x - 6.5 + side * 2.4, y: fy - 20, width: 13, height: 24, rx: 6.5 }),
            svgNode('rect', { class: 'avatar-cup-accent', x: x - 1.6 + side * 4.2, y: fy - 14, width: 3.2, height: 12, rx: 1.6 })]));
        const breath = group('avatar-breath', {}, [back, body, rim, face, front]);
        svg.append(group('avatar-poke', {}, [group('avatar-motion', {}, [group('avatar-tilt', {}, [breath])])]));
        if (options.bare) return svg;
        // Decorative only; accessible actions and status text live outside this aria-hidden SVG.
        const tx = Math.min(138, right + 1), ty = Math.max(22, crownY + 8);
        const effects = group('avatar-fx');
        effects.append(
            group('fx-think', { transform: `translate(${tx} ${ty + 2})` }, [
                svgNode('circle', { class: 'fx-think-trail', cx: -12, cy: 9, r: 2.7 }),
                svgNode('circle', { class: 'fx-think-trail', cx: -5.5, cy: 2, r: 4 }),
                group('fx-think-cloud', {}, [
                    svgNode('rect', { class: 'fx-think-pill', x: -4, y: -18, width: 28, height: 16, rx: 8 }),
                    ...[4, 10, 16].map(cx => svgNode('circle', { class: 'fx-think-dot', cx, cy: -10, r: 2 }))])]),
            group('fx-work', { transform: `translate(${tx + 4} ${ty + 3})` }, [
                svgNode('rect', { class: 'fx-work-bar', x: -9, y: -6, width: 4.8, height: 12, rx: 2.4 }),
                svgNode('rect', { class: 'fx-work-bar', x: -1.5, y: -11, width: 4.8, height: 17, rx: 2.4 }),
                svgNode('rect', { class: 'fx-work-bar', x: 6, y: -4, width: 4.8, height: 10, rx: 2.4 })]),
            group('fx-zzz', {}, [[-12, 2, 6.8], [-1, -10, 9], [12, -23, 11.4]].map(([x, y, s]) =>
                svgNode('path', { d: `M${tx + x} ${ty + y}h${s}l${-s} ${s}h${s}` }))),
            group('fx-spark', {}, [
                [left + 1, crownY + 20, .86, ''], [tx + 2, ty - 6, 1.12, ' is-warm'], [tx + 8, ty + 30, .68, ' is-cool']].map(([x, y, s, cls]) =>
                svgNode('g', { transform: `translate(${x} ${y}) scale(${s})` }, [svgNode('path', { class: `fx-star${cls}`, d: STAR })])).concat([
                svgNode('circle', { class: 'fx-confetti', cx: left + 12, cy: crownY + 4, r: 2.6 }),
                svgNode('circle', { class: 'fx-confetti is-warm', cx: tx - 14, cy: ty - 14, r: 2.2 })])),
            // Sweat sits on the left temple so it never collides with the failed badge on the right.
            group('fx-sweat', { transform: `translate(${Math.max(24, left + 13)} ${Math.max(38, fy - 24)})` }, [
                group('fx-drop', {}, [svgNode('path', { d: 'M0-8.5C4.5-1.5 5.6 1.5 5.6 3.8A5.6 5.6 0 0 1-5.6 3.8C-5.6 1.5-4.5-1.5 0-8.5Z' }),
                    svgNode('circle', { cx: -1.8, cy: 3, r: 1.5 })])]),
            group('fx-wave', { transform: `translate(${right + 5} ${shape.arms[1][1] - 25})` }, [svgNode('path', { d: 'M0 0Q5.5-4.5 4-11M7.5 4Q15.5-3 13-13.5' })]),
            group('fx-poke', { transform: `translate(${crownX} ${Math.max(18, crownY - 6)})` }, [svgNode('path', { class: 'fx-heart', d: HEART })]));
        for (const [state, mark, dot] of [['waiting', 'M-4.4-3.6C-4.4-9.8 4.4-9.8 4.4-3.6C4.4-.5 0-.6 0 2.8', 7.4], ['failed', 'M0-7.4V1.2', 6.8]]) {
            effects.append(group(`avatar-badge is-${state}`, { transform: `translate(${tx} ${ty})` }, [group('avatar-badge-body', {}, [
                svgNode('circle', { class: 'avatar-badge-ring', cx: 0, cy: 0, r: 15 }),
                svgNode('path', { class: 'avatar-badge-disc', d: state === 'waiting' ? 'M-10.6 10.6A15 15 0 1 1-4 14.5L-17 20Z' : 'M0-14A14 14 0 1 1 0 14A14 14 0 1 1 0-14Z' }),
                svgNode('path', { class: 'avatar-badge-mark', d: mark }), svgNode('circle', { class: 'avatar-badge-dot', cx: 0, cy: dot, r: 1.8 })])]));
        }
        svg.append(effects);
        return svg;
    }
    const DEFAULT_PRESET_ID = 'pivane-pebble';
    function fallbackPreset(node) {
        const svg = vector({ kind: 'preset', id: DEFAULT_PRESET_ID });
        if (svg) { node.classList.add('is-preset'); node.append(svg); }
    }
    function render(profile, className = '', options) {
        const node = el('span', className); node.setAttribute('aria-hidden', 'true');
        const avatar = profile?.avatar;
        if (avatar?.kind === 'preset' || avatar?.kind === 'composed') {
            const svg = vector(avatar, options);
            if (svg) { node.classList.add('is-preset'); node.append(svg); }
            else { node.dataset[avatar.kind === 'preset' ? 'missingPreset' : 'missingComposition'] = ''; fallbackPreset(node); }
        } else if (avatar?.kind === 'image' && profile?.id && /^[a-f0-9]{64}$/.test(avatar.version || '')) {
            const img = document.createElement('img'); img.alt = ''; img.decoding = 'async';
            img.src = `/api/pi/profiles/${encodeURIComponent(profile.id)}/avatar?version=${encodeURIComponent(avatar.version)}`;
            img.addEventListener('error', () => { img.remove(); fallbackPreset(node); }, { once: true }); node.append(img);
        } else if (avatar?.kind === 'emoji' && avatar.value) node.textContent = avatar.value;
        else fallbackPreset(node);
        return node;
    }

    // Live faces follow the pointer with layered gaze parallax and bounce with a heart pop when pressed.
    const still = () => document.documentElement.dataset.avatarMotion === 'off' || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const liveFaces = () => document.querySelectorAll('[data-avatar-live="true"] > .pi-preset-svg');
    let frame = 0, pointer = null;
    function follow() {
        frame = 0;
        for (const svg of liveFaces()) {
            const box = svg.getBoundingClientRect();
            if (!pointer || !box.width || still()) {
                for (const prop of ['--avatar-look-x', '--avatar-look-y', '--avatar-pupil-x', '--avatar-pupil-y', '--avatar-tilt']) svg.style.removeProperty(prop);
                continue;
            }
            const dx = pointer.x - (box.left + box.width / 2), dy = pointer.y - (box.top + box.height * .56), distance = Math.hypot(dx, dy) || 1;
            const reach = Math.min(1, distance / (box.width * 1.6)) * 3.4;
            const lx = dx / distance * reach, ly = dy / distance * reach * .8;
            svg.style.setProperty('--avatar-look-x', `${lx.toFixed(2)}px`);
            svg.style.setProperty('--avatar-look-y', `${ly.toFixed(2)}px`);
            svg.style.setProperty('--avatar-pupil-x', `${(lx * .45).toFixed(2)}px`);
            svg.style.setProperty('--avatar-pupil-y', `${(ly * .45).toFixed(2)}px`);
            svg.style.setProperty('--avatar-tilt', `${(lx * .42).toFixed(2)}deg`);
        }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(follow); };
    document.addEventListener('pointermove', event => { if (event.pointerType === 'touch') return; pointer = { x: event.clientX, y: event.clientY }; schedule(); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { pointer = null; schedule(); });
    function poke(svg) {
        if (!svg || still()) return;
        svg.classList.remove('is-poked'); void svg.getBoundingClientRect(); svg.classList.add('is-poked');
        clearTimeout(svg.pokeTimer); svg.pokeTimer = setTimeout(() => svg.classList.remove('is-poked'), 720);
    }
    document.addEventListener('pointerdown', event => {
        const face = event.target instanceof Element && event.target.closest('[data-avatar-live="true"], .pi-avatar-stage');
        if (face) poke(face.querySelector('.pi-preset-svg'));
    }, { passive: true });

    // A face that welcomes someone waves once, then settles into its live idle pose.
    function greet(node, duration = 2800) {
        if (!node?.querySelector?.('.pi-preset-svg')) return node;
        node.dataset.avatarState = 'greeting'; node.dataset.avatarLive = 'true';
        setTimeout(() => { if (node.dataset.avatarState === 'greeting') node.dataset.avatarState = 'idle'; }, duration);
        return node;
    }
    function orderedPresets() {
        const cat = catalog(), all = cat?.presets || [];
        if (!cat?.featuredPresets) return all;
        const map = new Map(all.map(item => [item.id, item])), seen = new Set(), out = [];
        for (const id of cat.featuredPresets) if (map.has(id)) { out.push(map.get(id)); seen.add(id); }
        for (const item of all) if (!seen.has(item.id)) out.push(item);
        return out;
    }
    function orderedParts(field) {
        const cat = catalog(), all = cat?.groups?.[field] || [];
        if (field !== 'palette' || !cat?.paletteOrder) return all;
        const map = new Map(all.map(item => [item.id, item])), seen = new Set(), out = [];
        for (const id of cat.paletteOrder) if (map.has(id)) { out.push(map.get(id)); seen.add(id); }
        for (const item of all) if (!seen.has(item.id)) out.push(item);
        return out;
    }
    function choices(selected, onSelect) {
        const list = el('div', 'pi-avatar-presets');
        list.setAttribute('role', 'group'); list.setAttribute('aria-label', t('预设形象'));
        for (const design of orderedPresets()) {
            const item = button('', 'pi-avatar-preset');
            item.dataset.avatarPreset = design.id; item.setAttribute('aria-pressed', String(selected?.kind === 'preset' && selected.id === design.id));
            const face = render({ avatar: { kind: 'preset', id: design.id } }, 'pi-bot-face is-lg');
            item.style.setProperty('--avatar-tint', design.body);
            item.append(face, el('span', '', t(design.name)));
            // The hovered or focused card says hello; every other card stays a static picture.
            const wave = on => { face.dataset.avatarState = on ? 'greeting' : 'idle'; face.dataset.avatarLive = String(on); };
            for (const [type, on] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]]) item.addEventListener(type, () => wave(on));
            item.addEventListener('click', () => {
                for (const child of list.children) child.setAttribute('aria-pressed', String(child === item));
                onSelect({ kind: 'preset', id: design.id });
            }); list.append(item);
        }
        return list;
    }
    const STATES = [['idle', '待机', 'fa-face-smile'], ['thinking', '思考', 'fa-lightbulb'], ['working', '干活', 'fa-bolt'], ['waiting', '等你', 'fa-hand'],
        ['done', '完成', 'fa-sparkles'], ['failed', '失败', 'fa-circle-exclamation'], ['sleeping', '睡觉', 'fa-moon'], ['greeting', '招呼', 'fa-hand-sparkles']];
    const PARTS = [['shape', '形状', 'fa-shapes'], ['palette', '配色', 'fa-palette'], ['eyes', '眼睛', 'fa-eye'], ['mouth', '嘴部', 'fa-face-laugh'], ['decoration', '装饰', 'fa-crown']];

    // Local draft editor. The settings owner still owns Save, conflicts and picture uploads.
    function editor({ value, saved, profile, onChange, pictureControls }) {
        const root = el('div', 'pi-avatar-editor');
        const tabs = el('div', 'pi-avatar-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', t('形象来源'));
        const panels = new Map(), tabButtons = new Map(), slotButtons = new Map(), partRows = new Map(), locks = new Set(), history = [];
        let current = structuredClone(value), mode = value?.kind === 'composed' ? 'compose' : value?.kind === 'image' ? 'picture' : 'preset';
        let activeSlot = 'shape', state = 'idle', disabled = false, draftImage = null, intersecting = false, popTimer = 0;
        const fallback = () => catalog().toComposition({ kind: 'preset', id: DEFAULT_PRESET_ID });
        const recipeOf = avatar => catalog().toComposition(avatar) || fallback();

        const hero = el('div', 'pi-avatar-hero'), heroTop = el('div', 'pi-avatar-hero-top'), heroMeta = el('div', 'pi-avatar-hero-meta');
        const stage = el('div', 'pi-avatar-stage pi-bot-sheet-avatar-face'), caption = el('div', 'pi-avatar-caption'), tip = el('span', 'pi-avatar-stage-tip', t('点它互动'));
        const states = el('div', 'pi-avatar-states'); states.setAttribute('role', 'group'); states.setAttribute('aria-label', t('预览形象状态'));
        const visible = () => root.isConnected && (root.checkVisibility ? root.checkVisibility() : root.getClientRects().length > 0);
        const animate = () => { const face = stage.firstElementChild; if (face) face.dataset.avatarLive = String(intersecting && !document.hidden && visible()); };
        const paint = () => {
            const node = render({ ...profile, avatar: current }, 'pi-bot-face is-xl');
            if (draftImage) { const img = el('img'); img.src = draftImage; img.alt = ''; node.replaceChildren(img); node.classList.remove('is-preset'); }
            node.dataset.avatarState = state; stage.replaceChildren(node);
            const design = !draftImage && catalog().resolve(current);
            stage.style.setProperty('--avatar-tint', design ? design.body : 'transparent');
            states.hidden = !design; tip.hidden = !design;
            caption.textContent = draftImage || current?.kind === 'image' ? t('自己的图片')
                : current?.kind === 'preset' ? t(catalog().find(current.id)?.name || '预设形象')
                : design ? `${t(design.shape.name)} · ${t(design.palette.name)}` : t('预设形象');
            for (const item of states.children) item.setAttribute('aria-pressed', String(item.dataset.avatarStateOption === state));
            animate();
        };
        for (const [id, label, glyph] of STATES) {
            const item = button(t(label), 'pi-avatar-state', glyph === 'fa-sparkles' ? 'fa-wand-magic-sparkles' : glyph);
            item.dataset.avatarStateOption = id; item.setAttribute('aria-label', t(label)); item.title = t(label);
            // Pressing the active chip again replays its one-shot motion.
            item.addEventListener('click', () => { state = id; paint(); });
            states.append(item);
        }
        const motionChoice = el('label', 'pi-avatar-motion-choice'), motionInput = el('input'); motionInput.type = 'checkbox'; motionInput.checked = readMotion();
        motionInput.addEventListener('change', () => {
            try { localStorage.setItem('ohmybuddy-avatar-motion', motionInput.checked ? 'on' : 'off'); } catch { /* Current page still honors the preference. */ }
            document.documentElement.dataset.avatarMotion = motionInput.checked ? 'on' : 'off';
        });
        motionChoice.append(motionInput, el('span', 'pi-avatar-switch'), document.createTextNode(t('播放形象动画')));
        heroMeta.append(caption, tip, motionChoice);
        heroTop.append(stage, heroMeta);
        hero.append(heroTop, states);

        const slotBar = el('div', 'pi-avatar-slots'); slotBar.setAttribute('role', 'group'); slotBar.setAttribute('aria-label', t('搭配部位'));
        const parts = el('div', 'pi-avatar-parts'), controls = new Map();
        const decorationNote = el('p', 'pi-avatar-part-note', t('灰色装饰暂不适合当前轮廓')); decorationNote.hidden = true;
        function showSlot(field) {
            activeSlot = field;
            for (const [key, row] of partRows) row.hidden = key !== field;
            for (const [key, item] of slotButtons) item.setAttribute('aria-pressed', String(key === field));
        }
        function sync() {
            const recipe = recipeOf(current);
            const activePalette = catalog().part('palette', recipe.palette);
            const paletteSlot = slotButtons.get('palette');
            if (paletteSlot && activePalette) paletteSlot.style.setProperty('--slot-swatch', activePalette.body);
            let anyDisabledDecoration = false;
            for (const [field, { list, name }] of controls) {
                for (const option of list.children) {
                    const item = catalog().part(field, option.dataset.avatarOption), next = { ...recipe, [field]: item.id };
                    // A shape that cannot wear the current accessory previews, and later applies, without it.
                    if (field === 'shape' && !catalog().compatible(next)) next.decoration = 'none';
                    const fits = catalog().compatible(next);
                    if (field === 'decoration' && !fits) anyDisabledDecoration = true;
                    option.disabled = disabled || !fits; option.hidden = Boolean(item.legacy && item.id !== recipe.palette);
                    option.setAttribute('aria-pressed', String(item.id === recipe[field]));
                    option.title = fits ? t(item.name) : t('{0}（这个形状戴不了）', t(item.name));
                    if (field === 'palette') continue;
                    option.replaceChildren(render({ avatar: fits ? next : { ...next, decoration: 'none' } }, 'pi-avatar-mini',
                        { bare: true, focus: field === 'eyes' || field === 'mouth' ? 'face' : undefined, pad: field === 'shape' || field === 'decoration' }));
                }
                name.textContent = t(catalog().part(field, recipe[field]).name);
            }
            decorationNote.hidden = !anyDisabledDecoration;
            for (const child of presets.children) child.setAttribute('aria-pressed', String(current?.kind === 'preset' && current.id === child.dataset.avatarPreset));
            undo.disabled = disabled || !history.length;
            reset.disabled = disabled || (!draftImage && catalog().same(current, saved));
            paint();
        }
        function choose(next, remember = true) {
            if (disabled) return;
            if (remember && current) { history.push(structuredClone(current)); if (history.length > 30) history.shift(); }
            current = structuredClone(next); sync(); onChange(structuredClone(current));
            stage.classList.remove('is-pop'); void stage.offsetWidth; stage.classList.add('is-pop');
            clearTimeout(popTimer); popTimer = setTimeout(() => stage.classList.remove('is-pop'), 500);
        }
        const presets = choices(current, next => choose(next));
        for (const [field, label, glyph] of PARTS) {
            const slot = el('button', `pi-avatar-slot is-${field}`); slot.type = 'button'; slot.dataset.avatarSlot = field;
            slot.append(field === 'palette' ? el('span', 'pi-avatar-slot-dot') : icon(glyph), el('span', '', t(label)));
            slot.addEventListener('click', () => showSlot(field));
            slotButtons.set(field, slot); slotBar.append(slot);

            const row = el('div', 'pi-avatar-part'), head = el('div', 'pi-avatar-part-head'), name = el('span', 'pi-avatar-part-name');
            const list = el('div', `pi-avatar-options is-${field}`); list.dataset.avatarPart = field;
            list.setAttribute('role', 'group'); list.setAttribute('aria-label', t(label));
            for (const item of orderedParts(field)) {
                const option = el('button', `pi-avatar-option is-${field}`); option.type = 'button'; option.dataset.avatarOption = item.id;
                option.setAttribute('aria-label', t(item.name));
                if (field === 'palette') {
                    option.style.setProperty('--swatch', item.body);
                    option.style.setProperty('--swatch-hi', item.hi);
                    option.style.setProperty('--swatch-deep', item.deep);
                    option.append(el('span', 'pi-avatar-swatch'));
                }
                option.addEventListener('click', () => {
                    const recipe = { ...recipeOf(current), [field]: item.id };
                    if (!catalog().compatible(recipe)) recipe.decoration = 'none';
                    choose(recipe);
                });
                list.append(option);
            }
            const lock = button(t('锁定'), 'pi-avatar-lock', 'fa-lock-open'); lock.dataset.avatarLock = field;
            lock.setAttribute('aria-label', t('锁定{0}', t(label))); lock.title = t('随机时保持不变'); lock.setAttribute('aria-pressed', 'false');
            lock.addEventListener('click', () => {
                if (locks.has(field)) locks.delete(field); else locks.add(field);
                const locked = locks.has(field);
                lock.setAttribute('aria-pressed', String(locked));
                lock.firstElementChild.className = `fa-solid ${locked ? 'fa-lock' : 'fa-lock-open'}`;
                lock.lastElementChild.textContent = locked ? t('已锁定') : t('锁定');
                slot.dataset.locked = String(locked);
            });
            controls.set(field, { list, name }); head.append(el('strong', '', t(label)), name, lock); row.append(head, list);
            if (field === 'decoration') row.append(decorationNote);
            partRows.set(field, row); parts.append(row);
        }
        const random = button(t('帮我搭一个'), 'pi-avatar-control is-primary', 'fa-dice'); random.dataset.avatarRandom = '';
        random.addEventListener('click', () => {
            choose(catalog().randomize(current, [...locks]));
            random.classList.remove('is-rolling'); void random.offsetWidth; random.classList.add('is-rolling');
        });
        const undo = button(t('撤销'), 'pi-avatar-control', 'fa-rotate-left'); undo.dataset.avatarUndo = '';
        undo.addEventListener('click', () => { if (history.length) choose(history.pop(), false); });
        const reset = button(t('恢复已保存形象'), 'pi-avatar-control is-quiet', 'fa-clock-rotate-left');
        reset.addEventListener('click', () => { choose(saved); show(saved?.kind === 'image' ? 'picture' : saved?.kind === 'composed' ? 'compose' : 'preset'); });
        const adjust = button(t('调整这个形象'), 'pi-avatar-control', 'fa-sliders'); adjust.addEventListener('click', () => { show('compose'); choose(recipeOf(current)); });
        const compositionActions = el('div', 'pi-avatar-editor-actions'); compositionActions.append(random, undo);
        const presetActions = el('div', 'pi-avatar-editor-actions'); presetActions.append(adjust);
        const presetPanel = el('div', 'pi-avatar-panel'); presetPanel.append(presets, presetActions);
        const composePanel = el('div', 'pi-avatar-panel'); composePanel.append(compositionActions, slotBar, parts);
        const picturePanel = el('div', 'pi-avatar-panel');
        if (pictureControls) {
            const card = el('div', 'pi-avatar-picture-card');
            card.append(el('div', 'pi-avatar-picture-icon'), pictureControls);
            card.firstElementChild.append(icon('fa-image'));
            picturePanel.append(card);
        }
        const content = el('div', 'pi-avatar-editor-options');
        for (const [id, label, glyph, panel] of [['preset', '预设', 'fa-shapes', presetPanel], ['compose', '自己搭', 'fa-wand-magic-sparkles', composePanel], ['picture', '自己的图片', 'fa-image', picturePanel]]) {
            const item = button(t(label), 'pi-avatar-tab', glyph); item.dataset.avatarTab = id; tabButtons.set(id, item);
            item.addEventListener('click', () => show(id)); tabs.append(item); panels.set(id, panel); content.append(panel);
        }
        function show(id) {
            mode = id;
            for (const [key, panel] of panels) panel.hidden = key !== id;
            for (const [key, item] of tabButtons) item.setAttribute('aria-pressed', String(key === id));
        }
        const studio = el('div', 'pi-avatar-studio'); studio.append(tabs, content, reset);
        const layout = el('div', 'pi-avatar-editor-layout'); layout.append(hero, studio);
        root.append(layout);
        const observer = new IntersectionObserver(entries => {
            intersecting = entries.some(entry => entry.isIntersecting); animate();
        }); observer.observe(stage);
        document.addEventListener('visibilitychange', animate);
        showSlot(activeSlot); show(mode); sync();
        return { element: root, sync(next, image) {
            // The owner calls this on every repaint; an unchanged draft must not restart the preview.
            const unchanged = (image || null) === draftImage && catalog().same(current, next);
            draftImage = image || null;
            if (draftImage) { history.length = 0; show('picture'); }
            else if (mode === 'picture' && next?.kind !== 'image') show(next?.kind === 'composed' ? 'compose' : 'preset');
            if (unchanged) return;
            current = structuredClone(next); sync();
        }, setDisabled(value) {
            if (disabled === Boolean(value)) return;
            disabled = Boolean(value);
            for (const node of root.querySelectorAll('button,input')) node.disabled = disabled;
            if (!disabled) sync();
        }, dispose() { clearTimeout(popTimer); stage.firstElementChild?.setAttribute('data-avatar-live', 'false'); observer.disconnect(); document.removeEventListener('visibilitychange', animate); } };
    }
    globalThis.PiAvatar = Object.freeze({ render, choices, editor, greet });
})();
