import * as THREE from 'three';

const MAX_DELTA = 0.1; // clamp so a backgrounded/throttled tab doesn't jump-cut on return

export function startEngine({ renderer, scene, camera, composer, onUpdate }) {
    const clock = new THREE.Clock();

    function animate() {
        requestAnimationFrame(animate);

        const delta = Math.min(clock.getDelta(), MAX_DELTA);

        // Custom updates (particles, world rotation) passed from main.js
        if (onUpdate) onUpdate(delta);

        // Render using postprocessing composer instead of raw renderer
        composer.render();
    }

    animate();
}
