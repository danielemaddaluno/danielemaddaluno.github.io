/*
 * Little C Dragon, the mascot of Chinastic, at the top of projects/chinastic/index.html.
 *
 * It comes in from the left edge of the window like the snake of the old phone game, eats 中 and 文 ("Chinese"),
 * grows, curls up into the C and turns to crystal while the logo closes around it. From then on it is the logo, and it
 * blinks now and then. It is the same journey as on the home page of Chinastic, from which this code comes.
 *
 * The page holds the finished logo, <svg class="mascot" data-dragon>: without JavaScript, or for whoever asks for less
 * motion, that is what they see. Everything is measured in the units of that drawing, a square of 512.
 */
(() => {
    'use strict';

    const LOGO = {
        red: '#dc2626',
        yellow: '#ffd35c',
        ink: '#1b1a1f',
        body: 'M128 138H248L274 93L300 138H316L342 93L368 138H384V202H192V310H384L339 342L384 374H128Z',
    };

    const HALF = 32;          // half the width of the body
    const EARS = [110, 42];   // how far behind the tip of the head each ear is, with the eye under it
    const LONG = 620;         // the length of the C uncurled
    const GROW = 160;         // how much of it each character gives
    const SPEED = 1350;       // units a second...
    const LONGEST = 3.2;      // ...but a very wide window never takes longer than this
    const BRAKE = 0.42;       // it slows down into place
    const BLINKS = [0.16, 0.4]; // seconds after it has curled up
    const CRYSTAL = 0.68;
    const DONE = 1.36;

    const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
    const mix = (a, b, share) => a + (b - a) * share;
    const soft = (share) => share * share * (3 - 2 * share);
    const poly = (shapes) => shapes
        .map((points) => `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`)
        .join('');

    /** A way of right angles; `q` is how far along it, `side` is to the left of whoever walks it. */
    function track(points) {
        const legs = [];
        points.slice(1).forEach(([x, y], i) => {
            const [a, b] = points[i];
            const before = legs[i - 1];
            const from = before ? before.to : 0;
            const dx = Math.sign(x - a);
            const dy = Math.sign(y - b);
            // In degrees and without jumps: a turn is always a quarter
            const angle = before ? before.angle + 90 * Math.sign(before.dx * dy - before.dy * dx) : 0;
            legs.push({ x: a, y: b, dx, dy, from, to: from + Math.abs(x - a) + Math.abs(y - b), angle });
        });
        const last = legs.length - 1;
        const legAt = (q) => Math.max(0, legs.filter((leg) => leg.from <= q).length - 1);
        const point = (leg, q, side = 0) => [
            leg.x + leg.dx * (q - leg.from) + leg.dy * side,
            leg.y + leg.dy * (q - leg.from) - leg.dx * side,
        ];

        /** The place, the direction in degrees, and the room for an ear: on the inside of a corner there is less. */
        function where(q) {
            const i = legAt(q);
            const leg = legs[i];
            const before = i ? q - leg.from : Infinity;
            const after = i < last ? leg.to - q : Infinity;
            let angle = leg.angle;
            if (before < 24) angle = mix(legs[i - 1].angle, leg.angle, soft(0.5 + before / 48));
            else if (after < 24) angle = mix(leg.angle, legs[i + 1].angle, soft(0.5 - after / 48));
            let turn = 0;
            if (before < after) turn = leg.angle - legs[i - 1].angle;
            else if (i < last) turn = legs[i + 1].angle - leg.angle;
            return { leg, p: point(leg, q), angle, room: Math.min(before, after) - (turn < 0 ? 40 : 6) };
        }

        /** One piece for each leg between tail and head: at a corner it first fills the square, then turns. */
        function body(tail, head) {
            const first = legAt(tail + HALF);
            const end = legs.findIndex((leg, i) => i === last || head <= leg.to + HALF);
            return legs.slice(first, end + 1).map((leg, i) => {
                const start = i ? leg.from - HALF : tail;
                const stop = first + i === end ? head : leg.to + HALF;
                const piece = [point(leg, start, HALF), point(leg, stop, HALF), point(leg, stop, -HALF), point(leg, start, -HALF)];
                return i ? piece : [...piece, point(leg, start + 45)]; // the forked tail
            });
        }

        /** The two ears: they fold where a corner leaves no room for them. */
        const ears = (head) => EARS.map((behind) => {
            const q = head - behind;
            const { leg, room } = where(q);
            const up = 45 * soft(clamp(room / 34));
            return [point(leg, q - 26, HALF - 3), point(leg, q - 26, HALF), point(leg, q, HALF + up),
                point(leg, q + 26, HALF), point(leg, q + 26, HALF - 3)];
        });

        return { legs, length: legs[last].to, where, body, ears };
    }

    /** The triangles the C is cut into while it is a crystal: when each one flashes, and its own light. */
    const FACETS = [];
    for (let y = 90; y < 380; y += 48) {
        for (let x = 124; x < 390; x += 48) {
            const corners = [[x, y], [x + 48, y], [x + 48, y + 48], [x, y + 48]];
            const halves = ((x + y) / 48) % 2 < 1 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]];
            halves.forEach((half) => {
                const triangle = half.map((i) => corners[i]);
                const mid = triangle.reduce((sum, [a, b]) => sum + a - 124 + (b - 90), 0) / 3 / 560;
                const shade = (((Math.sin(FACETS.length * 12.9898) * 43758.5453) % 1) + 1) % 1;
                FACETS.push({ d: poly([triangle]), mid, shade });
            });
        }
    }

    /** The whole journey, from `left` (the edge of the window) into the C. */
    function journey(left) {
        const start = Math.min(left, -60) - 20;
        // The last three legs are the C
        const way = track([[start, 514], [-12, 514], [-12, -88], [504, -88], [504, 342], [160, 342], [160, 170], [384, 170]]);
        const food = [{ char: '中', q: way.legs[2].from + 268 }, { char: '文', q: way.legs[3].from + 215 }]
            .map((bite) => ({ ...bite, p: way.where(bite.q).p }));
        const trip = Math.min(LONGEST, way.length / SPEED + BRAKE / 2);
        const speed = way.length / (trip - BRAKE / 2);
        const headAt = (t) => {
            const s = clamp(t, 0, trip);
            const over = Math.max(0, s - (trip - BRAKE));
            return speed * (s - over ** 2 / (2 * BRAKE));
        };

        /** What is seen at the second `t`. */
        function frame(t) {
            const head = headAt(t);
            const eaten = food.reduce((sum, bite) => sum + clamp(head - bite.q, 0, GROW), 0);
            const tail = head - (LONG - GROW * food.length + eaten);
            const body = way.body(tail, head);
            // What it has eaten shows as a bump where it was, until the tail is past
            food.forEach(({ q, p: [x, y] }) => {
                const bump = HALF * 0.34 * Math.min(clamp((head - q - 40) / 50), clamp((q - tail - 90) / 50));
                const h = HALF + bump;
                if (bump > 0.2) body.push([[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]]);
            });
            const open = BLINKS.reduce((eye, at) => Math.min(eye, 1 - 0.9 * Math.sin(Math.PI * clamp((t - trip - at) / 0.17))), 1);
            const crystal = t - trip - CRYSTAL;
            const land = clamp((t - trip + 0.06) / 0.32);
            const squash = Math.sin(land * Math.PI * 2) * (1 - land) * 0.06;
            const grow = clamp((crystal - 0.12) / 0.46);
            return {
                body: poly(body),
                ears: poly(way.ears(head)),
                eyes: EARS.map((behind) => {
                    const { p: [x, y], angle } = way.where(head - behind);
                    return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(1 ${open.toFixed(3)})`;
                }),
                // The characters pop up one after the other, breathe, and are gone once eaten
                food: food.map(({ q }, i) => (head < q - HALF
                    ? soft(clamp((t - 0.1 - i * 0.15) / 0.3)) * (1 + 0.07 * Math.sin(t * 9 + i * 2)) : 0)),
                // A flash runs across the C, then each triangle keeps its shade until they are one again
                facets: FACETS.map(({ mid, shade }) => {
                    const u = crystal - mid * 0.3;
                    const rest = shade > 0.45 ? (shade - 0.4) * 0.75 : (0.45 - shade) * 0.6;
                    return {
                        opacity: clamp(u / 0.05) * mix(0.95, rest, soft(clamp((u - 0.05) / 0.12))) * (1 - clamp((crystal - 0.5) / 0.18)),
                        fill: shade <= 0.45 && u >= 0.17 ? '#5c0a0a' : '#fff',
                    };
                }),
                scale: [1 + squash, 1 - squash],
                // The red and yellow squares grow from behind the C: a little past their size, then back
                tile: {
                    opacity: clamp(grow / 0.25),
                    scale: grow ? 0.5 + 0.5 * (1 + 2.2 * (grow - 1) ** 3 + 1.2 * (grow - 1) ** 2) : 0.5,
                },
            };
        }

        return { food, frame, length: trip + DONE };
    }

    function draw(tag, attributes, children = []) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
        node.append(...children);
        return node;
    }

    const aroundCenter = (x, y = x) => `translate(256 256) scale(${x.toFixed(3)} ${y.toFixed(3)}) translate(-256 -256)`;

    /** Plays the journey over the logo, which comes back at the end. */
    function play(svg, onHome) {
        const box = svg.getBoundingClientRect();
        const trip = journey((-box.left * 512) / box.width);
        const logo = [...svg.children];

        const tile = draw('g', { opacity: 0 }, [
            draw('rect', { width: 512, height: 512, rx: 116, fill: LOGO.red }),
            draw('rect', { x: 64, y: 64, width: 384, height: 384, rx: 60, fill: LOGO.yellow }),
        ]);
        const food = trip.food.map(({ char }) => draw('text', { y: 46, transform: 'scale(0)' }, [char]));
        const body = draw('path', { fill: LOGO.red });
        const ears = draw('path', { fill: LOGO.red });
        const eyes = EARS.map(() => draw('path', { d: 'M0-2.75v5.5', transform: 'scale(0)' }));
        const facets = FACETS.map(({ d }) => draw('path', { d, opacity: 0 }));
        const stage = draw('g', {}, [
            body, ears,
            draw('g', { stroke: LOGO.ink, 'stroke-width': 22, 'stroke-linecap': 'round' }, eyes),
            draw('g', { 'clip-path': 'url(#dragon-c)' }, facets),
        ]);
        svg.replaceChildren(
            draw('clipPath', { id: 'dragon-c' }, [draw('path', { d: LOGO.body })]),
            tile, draw('g', { class: 'mascot-food' }, food), stage,
        );

        let t = 0;
        let last = 0;
        const step = (now) => {
            // A frame that comes late (another tab was in front) only makes it late: it does not jump
            t += last ? Math.min(0.05, (now - last) / 1000) : 0;
            last = now;
            if (t >= trip.length) {
                svg.replaceChildren(...logo);
                onHome();
                return;
            }
            const seen = trip.frame(t);
            body.setAttribute('d', seen.body);
            ears.setAttribute('d', seen.ears);
            eyes.forEach((eye, i) => eye.setAttribute('transform', seen.eyes[i]));
            food.forEach((char, i) => char.setAttribute('transform',
                `translate(${trip.food[i].p.join(' ')}) scale(${seen.food[i].toFixed(3)})`));
            facets.forEach((facet, i) => {
                facet.setAttribute('opacity', seen.facets[i].opacity.toFixed(3));
                facet.setAttribute('fill', seen.facets[i].fill);
            });
            stage.setAttribute('transform', aroundCenter(...seen.scale));
            tile.setAttribute('transform', aroundCenter(seen.tile.scale));
            tile.setAttribute('opacity', seen.tile.opacity.toFixed(3));
            requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    function blinkNowAndThen(eyes) {
        const shut = [{ transform: 'none' }, { transform: 'scaleY(.1)', offset: 0.35 }, { transform: 'none', offset: 0.7 }, { transform: 'none' }];
        setTimeout(() => {
            eyes.animate(shut, { duration: 240, iterations: Math.random() < 0.3 ? 2 : 1 });
            blinkNowAndThen(eyes);
        }, 2500 + Math.random() * 4500);
    }

    // For the tests
    window.LittleDragon = { LOGO, journey, play };

    const svg = document.querySelector('[data-dragon]');
    if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    svg.dataset.dragon = 'moving';
    play(svg, () => {
        svg.dataset.dragon = 'home';
        blinkNowAndThen(svg.querySelector('.mascot-eyes'));
    });
})();
