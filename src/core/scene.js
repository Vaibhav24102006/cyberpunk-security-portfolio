import * as THREE from 'three';
import { EffectComposer } from 'postprocessing';
import { RenderPass } from 'postprocessing';
import { EffectPass } from 'postprocessing';
import { BloomEffect } from 'postprocessing';
import { DepthOfFieldEffect } from 'postprocessing';
import { SMAAEffect, SMAAPreset } from 'postprocessing';

// 1. Scene
export const scene = new THREE.Scene();
// Phase 5: pitch/charcoal black background + dense dark-purple fog. Zones are
// now spaced 60-120 units apart (see zones.js), so this density is what keeps
// each asset hidden until the camera is actually close to it.
scene.background = new THREE.Color(0x030308);
scene.fog = new THREE.FogExp2(0x04020a, 0.025);

// 2. Camera
export const camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);
// Initial position/rotation is owned solely by setupScroll() in interaction/scroll.js —
// keeping a single source of truth avoids the camera snapping on first frame.

// 3. Renderer
export const renderer = new THREE.WebGLRenderer({
    canvas: document.querySelector('#webgl'),
    antialias: true,
    alpha: false,
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// Dynamic Pixel Ratio to save massive fragment overhead on mobile
const isMobile = window.innerWidth < 800;
const maxPixelRatio = isMobile ? 1 : 2;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxPixelRatio));
renderer.setClearColor(0x030308);

// 4. Post-processing (Depth of Field + Bloom + SMAA)
export const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

// Raised threshold + tightened smoothing so only genuinely emissive surfaces
// (neon cyan/magenta materials, the grid) bloom, instead of the whole scene
// glowing under ACES tone mapping.
const bloomEffect = new BloomEffect({
    intensity: 1.2,
    kernelSize: 3, /* Resolution.AUTO_SIZE */
    luminanceThreshold: 0.75,
    luminanceSmoothing: 0.2,
});

const dofEffect = new DepthOfFieldEffect(camera, {
    focusRange: 4,
    bokehScale: 1.4,
});

// Auto-focus target — mutated every frame by updateDepthOfField() to sit a fixed
// distance in front of the camera, so whatever's currently being scrolled past
// (the Guardian at z=0, the project pillars, ...) stays sharp while the neon
// floor grid and far particle layers fall out of focus naturally.
const dofFocusTarget = new THREE.Vector3(0, 2, 0);
dofEffect.target = dofFocusTarget;
const DOF_LOOKAHEAD = 6;

const smaaEffect = new SMAAEffect({ preset: SMAAPreset.HIGH });

composer.addPass(new EffectPass(camera, dofEffect, bloomEffect));
// SMAA runs in its own final pass so it anti-aliases the fully composited frame,
// not an intermediate buffer.
composer.addPass(new EffectPass(camera, smaaEffect));

export function updateDepthOfField(camera) {
    dofFocusTarget.set(0, 2, camera.position.z - DOF_LOOKAHEAD);
}

export function resize(camera, renderer, composer) {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    composer.setSize(window.innerWidth, window.innerHeight);
}
