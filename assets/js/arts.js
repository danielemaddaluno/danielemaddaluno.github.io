/*
 * The animations of projects/arts/index.html, drawn live on a canvas: no GIF, no video.
 *
 *   <a href="flower-1.webp" data-art="flower-1"><img src="flower-1.webp" alt="..."></a>
 *
 * The canvas lies on top of the picture, which stays for whoever has no JavaScript or asks the
 * system for less motion. Only the animations on the screen are drawn. The image viewer
 * (gallery.js) calls play() on its own copy.
 *
 * Every animation is { size, loop, draw(c, t) }: side of its square drawing area, seconds after
 * which it starts again (none: it never repeats), and what to draw at the second t.
 */
(() => {
    'use strict';

    const TAU = Math.PI * 2;
    const DARK = '#404040';
    const RAINBOW = [[235, 0, 10], [239, 208, 14], [120, 255, 12], [35, 255, 44], [33, 255, 253], [0, 22, 253], [129, 0, 254], [235, 0, 240]];

    // ---------- Helpers ----------

    // From a to b and back, once for every unit of p: as a cosine (starting from b) or in a straight line.
    const cosine = (p, a, b) => a + (b - a) * (1 + Math.cos(TAU * p)) / 2;
    const triangle = (p, a, b) => a + (b - a) * (1 - Math.abs(1 - 2 * (p - Math.floor(p))));

    // The colour at position i of a list, blended with the next one.
    function blend(colors, i) {
        const from = Math.floor(i);
        const a = colors[from % colors.length];
        const b = colors[(from + 1) % colors.length];
        return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * (i - from))).join(',')})`;
    }

    function clear(c, size, color) {
        c.fillStyle = color;
        c.fillRect(0, 0, size, size);
    }

    function dot(c, x, y, diameter) {
        c.beginPath();
        c.arc(x, y, Math.abs(diameter) / 2, 0, TAU);
        c.fill();
    }

    function square(c, x, y, side, degrees) {
        c.save();
        c.translate(x, y);
        c.rotate(degrees * Math.PI / 180);
        c.fillRect(-side / 2, -side / 2, side, side);
        c.restore();
    }

    // ---------- Flowers ----------

    // 300 dots around a centre, each a little faster than the one before; the same distance also
    // moves the dots along the four walls. `start` is a moment when the figure is already open.
    const flower = (version, start) => ({
        size: 600,
        draw(c, t) {
            clear(c, 600, '#000');
            const now = start + t;
            const byte = (x) => Math.max(0, Math.min(255, Math.round(x)));
            for (let i = 0; i < 300; i++) {
                const swing = Math.cos(0.005 * now * i);
                const distance = 200 + 50 * swing;
                const level = version === 1 ? (distance - 50) / 200 : (distance - 150) / 100;
                const size = 5 + level * 15;
                const radius = version === 4 ? 65 + 65 * swing : 130 * swing;
                const x = Math.cos(i);
                const y = Math.sin(i);
                c.fillStyle = version === 1
                    ? `rgb(0,${byte(255 * level)},255)`
                    : `rgb(${byte(255 * Math.sin(now))},${byte(255 * level)},${byte(255 * Math.cos(now))})`;
                dot(c, 300 + radius * x, 300 + radius * y, size * 0.5);
                dot(c, 300 + distance * x, 300 + distance, size * 0.75);
                dot(c, 300 + distance * x, 300 - distance, size * 0.75);
                dot(c, 300 + distance, 300 + distance * y, size * 0.75);
                dot(c, 300 - distance, 300 + distance * y, size * 0.75);
            }
        },
    });

    // ---------- Dots ----------

    const wave = {
        size: 300,
        loop: 10,
        draw(c, t) {
            clear(c, 300, '#000');
            for (let i = 0; i < 8; i++) {
                const place = (triangle(t / 20, 0, 8) + i) % 8;
                c.fillStyle = blend(RAINBOW, place);
                dot(c, place * 39 - 6, cosine((t / 10 + i / 8) * 3, 146.25, 153.75), 12);
            }
        },
    };

    // A grid of 5 x 5 dots; `first` and `second` give the size of every other one.
    const dots = (loop, first, second) => ({
        size: 300,
        loop,
        draw(c, t) {
            clear(c, 300, '#fff');
            c.fillStyle = DARK;
            for (let i = 0; i < 25; i++) {
                dot(c, 60 + (i % 5) * 45, 60 + Math.floor(i / 5) * 45, 30 * (i % 2 ? second(t) : first(t)));
            }
        },
    });

    // ---------- Squares and cubes ----------

    const squares = (from) => ({
        size: 300,
        loop: 5,
        draw(c, t) {
            clear(c, 300, '#fff');
            c.fillStyle = DARK;
            const turn = cosine(t / 5 * 2, from, 180);
            const each = (odd, side, degrees) => {
                for (let i = odd; i < 25; i += 2) square(c, 25 + (i % 5) * 62.5, 25 + Math.floor(i / 5) * 62.5, side, degrees);
            };
            each(0, 78.85, turn);
            each(1, 13, 0);
        },
    });

    // Three rhombi make a cube.
    function cube(c, x, y, scale, degrees) {
        const r = 30 * scale;
        const w = r * Math.sqrt(3) / 2;
        const faces = [
            ['#bc4040', [[0, 0], [-w, -r / 2], [0, -r], [w, -r / 2]]],
            [DARK, [[0, 0], [-w, -r / 2], [-w, r / 2], [0, r]]],
            ['#ac1e9e', [[0, 0], [w, -r / 2], [w, r / 2], [0, r]]],
        ];
        c.save();
        c.translate(x, y);
        c.rotate(degrees * Math.PI / 180);
        c.lineWidth = 0.35;
        faces.forEach(([color, points]) => {
            c.fillStyle = color;
            c.strokeStyle = color;
            c.beginPath();
            points.forEach(([px, py]) => c.lineTo(px, py));
            c.closePath();
            c.fill();
            c.stroke();
        });
        c.restore();
    }

    const cubes = {
        size: 400,
        loop: 24,
        draw(c, t) {
            clear(c, 400, '#fff');
            // A sixth of a turn every four seconds, quick at first, then still.
            const k = Math.min(1, Math.max(0, (t % 4 - 1.4) / 0.6));
            const degrees = 60 * (Math.floor(t / 4) + 1 - (1 - k) ** 2);
            const scale = cosine(t / 4, 0.8, 1);
            for (let i = 0; i < 25; i++) {
                const row = Math.floor(i / 5);
                cube(c, 83 + (i % 5) * 52 + (row % 2) * 26, 110 + row * 45, scale, degrees);
            }
        },
    };

    const ARTS = {
        'flower-1': flower(1, 60),
        'flower-3': flower(3, 36),
        'flower-4': flower(4, 120),
        wave,
        'pop-1': dots(5, (t) => triangle(t / 5 + 0.5, 0, 1), () => 1),
        'pop-2': dots(8, (t) => triangle(t / 4 + 0.5, 0, 1), (t) => triangle(t / 4, 0, 1)),
        'squares-1': squares(135),
        'squares-2': squares(0),
        cubes,
    };

    // ---------- Playing ----------

    function draw(name, canvas, seconds) {
        const art = ARTS[name];
        const c = canvas.getContext('2d');
        c.setTransform(canvas.width / art.size, 0, 0, canvas.width / art.size, 0, 0);
        art.draw(c, art.loop ? seconds % art.loop : seconds);
    }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const visible = new Set();
    let request = 0;
    let last = 0;

    function tick(now) {
        const elapsed = Math.min(0.1, (now - last) / 1000); // after a pause it goes on from where it was
        last = now;
        visible.forEach((canvas) => {
            if (!canvas.isConnected) { // the image viewer moved on
                visible.delete(canvas);
                watcher.unobserve(canvas);
                return;
            }
            const side = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
            if (side && canvas.width !== side) {
                canvas.width = side;
                canvas.height = side;
            }
            canvas.seconds += elapsed;
            draw(canvas.dataset.name, canvas, canvas.seconds);
        });
        request = visible.size && !still.matches ? requestAnimationFrame(tick) : 0;
    }

    function wake() {
        if (request || !visible.size || still.matches) return;
        last = performance.now();
        request = requestAnimationFrame(tick);
    }

    const watcher = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) visible.add(target);
            else visible.delete(target);
        });
        wake();
    });

    still.addEventListener('change', wake);

    // Puts the canvas on top of the picture inside `holder`, an element with data-art.
    function play(holder) {
        const canvas = document.createElement('canvas');
        canvas.dataset.name = holder.dataset.art;
        canvas.seconds = 0;
        canvas.setAttribute('aria-hidden', 'true'); // the picture under it has the text
        holder.append(canvas);
        watcher.observe(canvas);
    }

    document.querySelectorAll('main [data-art]').forEach(play);

    window.PortfolioArts = { names: Object.keys(ARTS), draw, play };
})();
