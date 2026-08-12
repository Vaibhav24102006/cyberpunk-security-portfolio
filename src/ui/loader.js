import { gsap } from 'gsap';

// Wires the boot-sequence overlay to a THREE.LoadingManager's lifecycle. Must be
// called before any loader.load() calls fire so onProgress/onLoad are in place
// before the manager's first event.
export function initLoader(manager) {
    const loaderEl = document.getElementById('loader');
    const progressEl = document.getElementById('progress');
    const barFillEl = document.getElementById('loader-bar-fill');

    if (!loaderEl) return;

    document.body.style.overflow = 'hidden';

    manager.onProgress = (url, itemsLoaded, itemsTotal) => {
        const pct = Math.round((itemsLoaded / itemsTotal) * 100);
        if (progressEl) progressEl.textContent = `${pct}%`;
        if (barFillEl) barFillEl.style.width = `${pct}%`;
    };

    manager.onLoad = () => {
        console.log('All models loaded');

        gsap.to(loaderEl, {
            opacity: 0,
            duration: 0.8,
            ease: 'power2.out',
            onComplete: () => {
                loaderEl.style.display = 'none';
                document.body.style.overflow = '';
            }
        });
    };
}
