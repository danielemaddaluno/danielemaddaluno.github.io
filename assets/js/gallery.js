/*
 * Image viewer for the project pages: opens the pictures of a page at full window size and
 * moves from one to the next with the arrows, showing title and text of each caption.
 *
 * Nothing to configure: include this script and write every picture as a link to its file,
 *
 *   <figure>
 *       <a href="assets/images/x.webp"><img src="assets/images/x.webp" alt="..." ...></a>
 *       <figcaption><strong>Title</strong>Text</figcaption>
 *   </figure>
 *
 * A link with data-phone shows its picture inside a phone (see style.css), in the page and here;
 * one with data-art keeps its animation (see arts.js).
 * All the pictures of the page form one sequence, in page order. A figure can hold several
 * links; without a <figcaption> the alt text is shown. Without JavaScript, or when opening a
 * link in a new tab, the plain link to the file still works.
 *
 * Keys: left and right arrows, Esc. On touch screens: swipe.
 */
(() => {
    'use strict';

    const IMAGE_RE = /\.(avif|gif|jpe?g|png|svg|webp)$/i;
    const SWIPE = 40; // pixels

    const links = [...document.querySelectorAll('main figure a[href]')]
        .filter((a) => IMAGE_RE.test(a.pathname) && a.querySelector('img'));

    if (!links.length || typeof HTMLDialogElement !== 'function') return;

    let viewer = null;
    let current = 0;

    const clean = (text) => text.replace(/\s+/g, ' ').trim();

    // What to show for a picture, read from the page so that captions are written only once.
    function describe(link) {
        const img = link.querySelector('img');
        const caption = link.closest('figure').querySelector('figcaption');
        const strong = caption && caption.querySelector('strong');
        const section = link.closest('section');
        const heading = (section && section.querySelector('h2')) || document.querySelector('main h1');
        const title = strong ? clean(strong.textContent) : '';
        const whole = clean(caption ? caption.textContent : img.alt);
        return {
            img,
            heading: heading ? clean(heading.textContent) : '',
            title: title.replace(/\.$/, ''), // "Home page." is a sentence in the page, a title here
            text: whole.slice(title.length).trim(),
        };
    }

    function build() {
        const dialog = document.createElement('dialog');
        dialog.className = 'gallery';
        dialog.setAttribute('aria-label', 'Image viewer');
        dialog.innerHTML = `
            <div class="gallery-bar">
                <p><span class="gallery-heading"></span> <span class="gallery-count"></span></p>
                <a class="gallery-file" target="_blank" rel="noopener">Full size</a>
                <button type="button" class="gallery-close" aria-label="Close" title="Close (Esc)">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13"/></svg>
                </button>
            </div>
            <button type="button" class="gallery-prev" data-step="-1" aria-label="Previous image" title="Previous image">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 2.5L5 8l5.5 5.5"/></svg>
            </button>
            <div class="gallery-stage"></div>
            <button type="button" class="gallery-next" data-step="1" aria-label="Next image" title="Next image" autofocus>
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 2.5L11 8l-5.5 5.5"/></svg>
            </button>
            <div class="gallery-caption" aria-live="polite">
                <p class="gallery-title"></p>
                <p class="gallery-text"></p>
            </div>`;

        if (links.length < 2) {
            dialog.querySelectorAll('[data-step], .gallery-count').forEach((node) => { node.hidden = true; });
        }

        dialog.addEventListener('click', (event) => {
            const arrow = event.target.closest('[data-step]');
            if (arrow) step(Number(arrow.dataset.step));
            // The X, or the empty space around the picture.
            else if (!event.target.closest('img, a, [data-phone], [data-art], .gallery-caption')) close();
        });

        // Esc, or the back gesture on Android.
        dialog.addEventListener('cancel', (event) => {
            event.preventDefault();
            close();
        });

        let start = null;
        dialog.addEventListener('touchstart', (event) => {
            const zoomed = window.visualViewport && window.visualViewport.scale > 1.01;
            start = event.touches.length === 1 && !zoomed ? event.touches[0] : null;
        }, { passive: true });
        dialog.addEventListener('touchend', (event) => {
            if (!start) return;
            const dx = event.changedTouches[0].clientX - start.clientX;
            const dy = event.changedTouches[0].clientY - start.clientY;
            start = null;
            if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
        }, { passive: true });

        document.body.append(dialog);
        return dialog;
    }

    function show(index) {
        current = (index + links.length) % links.length;
        const link = links[current];
        const { img, heading, title, text } = describe(link);

        // A new element each time, so the previous picture never shows under the new caption.
        const picture = document.createElement('img');
        ['width', 'height'].forEach((name) => {
            if (img.hasAttribute(name)) picture.setAttribute(name, img.getAttribute(name));
        });
        picture.alt = img.alt;
        picture.src = link.href;
        let shown = picture;
        if (link.dataset.phone) {
            shown = document.createElement('div');
            shown.dataset.phone = link.dataset.phone;
            shown.append(picture);
        }
        const animated = link.dataset.art && window.PortfolioArts;
        if (animated) {
            shown = document.createElement('div');
            shown.dataset.art = link.dataset.art;
            shown.append(picture);
        }
        viewer.querySelector('.gallery-stage').replaceChildren(shown);
        if (animated) window.PortfolioArts.play(shown);

        viewer.querySelector('.gallery-heading').textContent = heading;
        viewer.querySelector('.gallery-count').textContent = `${current + 1} / ${links.length}`;
        viewer.querySelector('.gallery-title').textContent = title;
        viewer.querySelector('.gallery-text').textContent = text;
        viewer.querySelector('.gallery-file').href = link.href;

        // Get the neighbours ready.
        [current - 1, current + 1].forEach((i) => {
            new Image().src = links[(i + links.length) % links.length].href;
        });
    }

    // Back to the last picture seen, not to the first one opened.
    function close() {
        viewer.close();
        links[current].focus();
    }

    function step(delta) {
        if (links.length > 1) show(current + delta);
    }

    links.forEach((link, index) => {
        link.setAttribute('aria-haspopup', 'dialog');
        link.addEventListener('click', (event) => {
            // Ctrl, Cmd or Shift + click: the visitor wants the file in a new tab or window.
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            viewer = viewer || build();
            show(index);
            viewer.showModal();
        });
    });

    document.addEventListener('keydown', (event) => {
        if (!viewer || !viewer.open || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        step(event.key === 'ArrowLeft' ? -1 : 1);
    });
})();
