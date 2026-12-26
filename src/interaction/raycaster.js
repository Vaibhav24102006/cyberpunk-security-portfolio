import * as THREE from 'three';

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-Infinity, -Infinity); // off-screen until first move

// Tap/click detection thresholds — a real tap or click never moves the
// pointer far or takes long; anything past this is a scroll-drag on touch
// devices (where there's no separate hover event to fall back on) and must
// NOT trigger a selection.
const TAP_MAX_MOVEMENT_PX = 12;
const TAP_MAX_DURATION_MS = 450;

let hoverTargets = [];
let hoveredRoot = null;
let onHoverStart = null;
let onHoverEnd = null;
let onSelect = null; // fired on a confirmed click/tap on a target (or null for empty space)
let currentCamera = null;

window.addEventListener('mousemove', (event) => {
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
});

let pointerDownAt = null; // { x, y, time } — null once consumed

window.addEventListener('pointerdown', (event) => {
    pointerDownAt = { x: event.clientX, y: event.clientY, time: performance.now() };
});

window.addEventListener('pointerup', (event) => {
    if (!pointerDownAt) return;
    const dx = event.clientX - pointerDownAt.x;
    const dy = event.clientY - pointerDownAt.y;
    const movement = Math.hypot(dx, dy);
    const duration = performance.now() - pointerDownAt.time;
    pointerDownAt = null;

    // A touch-scroll (or a mouse drag) moves the pointer well past a tap's
    // tolerance — ignoring those is what keeps scrolling from accidentally
    // selecting whatever pillar the finger happened to start/end over.
    if (movement > TAP_MAX_MOVEMENT_PX || duration > TAP_MAX_DURATION_MS) return;
    if (!onSelect || !currentCamera) return;

    const ndc = new THREE.Vector2(
        (event.clientX / window.innerWidth) * 2 - 1,
        -(event.clientY / window.innerHeight) * 2 + 1
    );
    raycaster.setFromCamera(ndc, currentCamera);
    const intersects = raycaster.intersectObjects(hoverTargets, true);
    const hitRoot = intersects.length > 0 ? findHoverRoot(intersects[0].object) : null;
    onSelect(hitRoot);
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

// Fired on a confirmed click/tap with the hit pillar root (or null if the
// click/tap missed every target) — kept separate from hover so a tap can
// "pin" a selection instead of merely previewing it the way desktop hover
// already does.
export function setSelectHandler(handler) {
    onSelect = handler;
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
    currentCamera = camera;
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
