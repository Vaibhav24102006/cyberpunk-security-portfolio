import { scene, camera, renderer, composer, resize, updateDepthOfField } from './core/scene.js';
import { setupWorld, updateWorld } from './world/world.js';
import { setupParticles, updateParticles } from './world/particles.js';
import { setupScroll } from './interaction/scroll.js';
import { setHoverTargets, setHoverHandlers, updateRaycaster } from './interaction/raycaster.js';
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
setHoverHandlers({
    onHoverStart: (pillar) => showHologram(pillar, scene),
    onHoverEnd: (pillar) => hideHologram(pillar),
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
