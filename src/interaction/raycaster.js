import * as THREE from 'three';

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-Infinity, -Infinity); // off-screen until first move

let hoverTargets = [];
let hoveredRoot = null;
let onHoverStart = null;
let onHoverEnd = null;

window.addEventListener('mousemove', (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
});

// Objects to test against — expected to be the pillar root Object3Ds (each with
// userData.project set). The array reference is held live, so callers can keep
// pushing to the same array as assets finish loading asynchronously.
export function setHoverTargets(objects) {
    hoverTargets = objects;
}

export function setHoverHandlers({ onHoverStart: start, onHoverEnd: end }) {
    onHoverStart = start;
    onHoverEnd = end;
}

// A pillar's GLTF hierarchy nests the actual meshes inside child groups, so a
// recursive intersection hits a leaf mesh, not the tagged root. Walk back up
// to find the ancestor carrying userData.project.
function findHoverRoot(object) {
    let current = object;
    while (current) {
        if (current.userData && current.userData.project) return current;
        current = current.parent;
    }
    return null;
}

export function updateRaycaster(camera) {
    raycaster.setFromCamera(pointer, camera);
    // Recursive flag (true) is required — without it, intersectObjects only tests
    // the top-level pillar Object3D itself, which has no geometry of its own and
    // therefore never registers a hit against the nested pillar.glb meshes.
    const intersects = raycaster.intersectObjects(hoverTargets, true);

    const hitRoot = intersects.length > 0 ? findHoverRoot(intersects[0].object) : null;

    if (hitRoot !== hoveredRoot) {
        if (hoveredRoot && onHoverEnd) onHoverEnd(hoveredRoot);
        if (hitRoot && onHoverStart) onHoverStart(hitRoot);
        hoveredRoot = hitRoot;
        document.body.style.cursor = hitRoot ? 'pointer' : 'default';
    }
}
