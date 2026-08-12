import * as THREE from 'three';
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { projectsData } from '../config/projects.js';

// Vite base URL — resolves to "/" in plain dev or "/cyberpunk-security-portfolio/" with the configured base
const BASE = import.meta.env.BASE_URL;

// LoadingManager driving the boot-sequence overlay — see ui/loader.js for
// onProgress/onLoad, which must be wired up before any loader.load() call below.
export const manager = new THREE.LoadingManager();
manager.onError = (url) => {
    console.error("LoadingManager: failed to load", url);
};

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');

const loader = new GLTFLoader(manager);
loader.setDRACOLoader(dracoLoader);

// Real-world top height of the Guardian model, used by scroll.js to arc the camera
// over the monument instead of clipping through its mesh. The fallback keeps the
// camera safely high before the GLB resolves; it's replaced with the true bounding
// box height as soon as the model loads.
export const guardianBounds = { top: 6 };

function enableShadows(root) {
    root.traverse((child) => {
        if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
        }
    });
}

export function loadGuardian(scene, objects) {
    const url = `${BASE}models/guardian.glb`;
    console.log("Loading guardian from", url);
    loader.load(url, (gltf) => {
        console.log("Guardian loaded", gltf);
        const guardian = gltf.scene;
        guardian.scale.set(4, 4, 4);
        guardian.position.set(0, 1.2, 0);
        enableShadows(guardian);

        scene.add(guardian);
        objects.push(guardian);

        guardian.updateMatrixWorld(true);
        guardianBounds.top = new THREE.Box3().setFromObject(guardian).max.y;
    }, undefined, (err) => {
        console.error("Failed to load guardian:", err);
    });
}

export function loadReactor(scene, objects) {
    const url = `${BASE}models/reactor.glb`;
    console.log("Loading reactor from", url);
    loader.load(url, (gltf) => {
        console.log("Reactor loaded", gltf);
        const reactor = gltf.scene;
        reactor.scale.set(6, 6, 6); // 4 * 1.5 asymmetric-staging scale-up
        reactor.position.set(15, -2, -50); // right-side anchor, off-center from the tunnel axis
        enableShadows(reactor);

        reactor.userData = { isReactor: true };
        scene.add(reactor);
        objects.push(reactor);
    }, undefined, (err) => {
        console.error("Failed to load reactor:", err);
    });
}

export function loadDrone(scene, objects) {
    const url = `${BASE}models/drone.glb`;
    console.log("Loading drone from", url);
    loader.load(url, (gltf) => {
        console.log("Drone loaded", gltf);
        const drone = gltf.scene;
        drone.scale.set(4, 4, 4);
        // Overhead sentinel: elevated near the ceiling on the left, angled down
        // as if scanning the player. Z is -140, not the requested -90 — see
        // zones.js for why (DOM/scroll-sync requires it deeper than the pillars).
        drone.position.set(-12, 8, -140);
        drone.rotation.x = 0.4; // tilt forward/down, "scanning" angle
        enableShadows(drone);

        drone.userData = { isDrone: true, time: 0 };
        scene.add(drone);
        objects.push(drone);
    }, undefined, (err) => {
        console.error("Failed to load drone:", err);
    });
}

// Populated as each pillar clone loads; the raycaster and hologram system hold
// this same array reference, so they see new pillars without re-registering.
export const pillars = [];

// Curved semi-circle facing the camera, not a straight line — the center pillar
// sits slightly deeper than the two flanking ones so the arc bows away from the
// viewer. Exported so world.js can place per-pillar floor decals at the same
// coordinates without duplicating them as a second hardcoded copy. Z is -85/-95,
// not the requested -135/-145 — see zones.js for why (DOM/scroll-sync requires
// this arc shallower than the drone, not deeper).
export const pillarLayout = [
    { x: -8, z: -85, rotationY: 0.35 },  // rotated inward, toward center
    { x: 0, z: -95, rotationY: 0 },       // dead center
    { x: 8, z: -85, rotationY: -0.35 },  // rotated inward, toward center
];

export function loadPillars(scene, objects) {
    const url = `${BASE}models/pillar.glb`;
    console.log("Loading pillar from", url);

    loader.load(url, (gltf) => {
        console.log("Pillar loaded", gltf);
        const basePillar = gltf.scene;

        pillarLayout.forEach(({ x, z, rotationY }, i) => {
            const pillar = basePillar.clone(true);
            pillar.scale.set(4, 4, 4);
            pillar.position.set(x, 1.2, z);
            pillar.rotation.y = rotationY;
            enableShadows(pillar);
            pillar.userData.project = projectsData[i];

            scene.add(pillar);
            objects.push(pillar);

            // Precompute a hologram anchor above the pillar's real bounding box so the
            // panel spawns just above the monument rather than at a guessed height.
            pillar.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(pillar);
            pillar.userData.hologramAnchor = new THREE.Vector3(
                (box.min.x + box.max.x) / 2,
                box.max.y + 0.6,
                (box.min.z + box.max.z) / 2
            );

            pillars.push(pillar);
        });
    }, undefined, (err) => {
        console.error("Failed to load pillar:", err);
    });
}

export function loadPortal(scene, objects) {
    const url = `${BASE}models/portal.glb`;
    console.log("Loading portal from", url);
    loader.load(url, (gltf) => {
        console.log("Portal loaded", gltf);
        const portal = gltf.scene;
        portal.scale.set(4, 4, 4);
        portal.position.set(0, 1.5, -200); // dead center, final exit
        enableShadows(portal);

        portal.userData = { isPortal: true };
        scene.add(portal);
        objects.push(portal);
    }, undefined, (err) => {
        console.error("Failed to load portal:", err);
    });
}
