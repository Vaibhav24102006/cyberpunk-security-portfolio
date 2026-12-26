import { scene, camera, renderer, composer, resize, updateDepthOfField } from './core/scene.js';
import { setupWorld, updateWorld } from './world/world.js';
import { setupParticles, updateParticles } from './world/particles.js';
import { setupScroll } from './interaction/scroll.js';
import { setHoverTargets, setHoverHandlers, setSelectHandler, updateRaycaster } from './interaction/raycaster.js';
import { showHologram, hideHologram, updateHolograms } from './interaction/holograms.js';
import { pillars, manager } from './world/models.js';
import { initLoader } from './ui/loader.js';
import { startEngine } from './core/engine.js';

// Boot-sequence overlay — must be wired before setupWorld() kicks off the GLB
// fetches so no onProgress/onLoad event fires before the handlers exist.
initLoader(manager);

// Setup everything
setupWorld(scene);
setupParticles(scene);
setupScroll(camera, scene);

// Hologram interaction — pillars is the same array models.js pushes into as
// each pillar clone finishes loading, so this stays in sync without re-wiring.
setHoverTargets(pillars);

// A click/tap "pins" a hologram open (selectedPillar); plain hover only
// previews it. Hover-end must not hide a pinned hologram — that's what lets
// a user tap a pillar, then look elsewhere, without it disappearing.
let selectedPillar = null;

function syncProjectTriggerState() {
    document.querySelectorAll('.project-trigger').forEach((btn) => {
        const index = Number(btn.dataset.pillarIndex);
        const isSelected = pillars[index] === selectedPillar;
        btn.setAttribute('aria-pressed', String(isSelected));
        btn.classList.toggle('is-selected', isSelected);
    });
}

function selectPillar(pillar) {
    // Clicking/tapping empty space (pillar === null) while nothing is
    // selected is a no-op — every click on the page runs through here (the
    // tap detector in raycaster.js is a global window listener), so this
    // guard is what stops clicking a nav link or button from throwing.
    if (!pillar && !selectedPillar) return;

    if (pillar === selectedPillar) {
        // Selecting the already-selected pillar again deselects it.
        hideHologram(selectedPillar);
        selectedPillar = null;
    } else {
        if (selectedPillar) hideHologram(selectedPillar);
        selectedPillar = pillar;
        if (selectedPillar) showHologram(selectedPillar, scene, true);
    }
    syncProjectTriggerState();
}

setHoverHandlers({
    onHoverStart: (pillar) => {
        if (pillar !== selectedPillar) showHologram(pillar, scene, false);
    },
    onHoverEnd: (pillar) => {
        if (pillar !== selectedPillar) hideHologram(pillar);
    },
});

// Fires on a confirmed click/tap (raycaster.js already filters out
// scroll-drags via movement/duration thresholds before calling this).
setSelectHandler((hitRoot) => selectPillar(hitRoot));

// Keyboard parity: each pillar-backed project in the HTML "Threat Analysis"
// panel has a real focusable button (see index.html). Activating it drives
// the exact same selection state a mouse click or tap would.
document.querySelectorAll('.project-trigger').forEach((btn) => {
    const index = Number(btn.dataset.pillarIndex);
    btn.addEventListener('click', () => {
        const pillar = pillars[index];
        if (pillar) selectPillar(pillar);
    });
});

// Escape clears whatever's pinned open, keyboard or pointer alike.
window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && selectedPillar) selectPillar(selectedPillar);
});

// Handle resize
window.addEventListener('resize', () => resize(camera, renderer, composer));

// Start the animation loop
startEngine({
    renderer,
    scene,
    camera,
    composer,
    onUpdate: (delta) => {
        updateWorld(delta);
        updateParticles();
        updateRaycaster(camera);
        updateHolograms(camera, pillars);
        updateDepthOfField(camera);
    }
});
