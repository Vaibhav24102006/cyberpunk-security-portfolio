import * as THREE from 'three';
import { zones } from './zones.js';
import { loadGuardian, loadReactor, loadDrone, loadPillars, loadPortal, pillarLayout } from './models.js';

const objects = [];

// Builds the architectural shell around the floating assets: a hexagonal
// "conduit" tunnel spanning the whole scroll corridor, plus per-asset
// containment structures (dais, field ring, tether beam, floor decals) so
// each model reads as installed in a facility rather than floating in a void.
// Kept to InstancedMesh for every repeated element to stay cheap.
function buildEnvironment(scene) {
    // --- The Conduit: hex-ring tunnel ---
    // Shortened along with the corridor — portal now sits at -200 (was -240) —
    // extended 20 units past it for margin, same ratio as before.
    const tunnelStart = 10;
    const tunnelEnd = -220;
    const ringSpacing = 5;
    const ringCenterY = 3;
    const majorRadius = 13;
    const minorRadius = 10.5;
    const ringCount = Math.floor((tunnelStart - tunnelEnd) / ringSpacing) + 1;

    // Heavy dark industrial steel, not neon: near-black base color, high
    // metalness, and only a faint emissive edge — enough to hint the structure
    // out of the fog without reading as a glowing arcade hoop.
    const majorMaterial = new THREE.MeshStandardMaterial({
        color: 0x0a0a12, metalness: 0.9, roughness: 0.2,
        emissive: 0x0a2a2a, emissiveIntensity: 0.15,
    });
    const minorMaterial = new THREE.MeshStandardMaterial({
        color: 0x0a0a12, metalness: 0.9, roughness: 0.2,
        emissive: 0x140a1e, emissiveIntensity: 0.12,
    });
    const strutMaterial = new THREE.MeshStandardMaterial({
        color: 0x0a0a12, metalness: 0.9, roughness: 0.25,
        emissive: 0x050510, emissiveIntensity: 0.08,
    });

    // tubularSegments=6 makes the torus loop itself hexagonal (not the tube
    // cross-section) — a solid structural "bulkhead" look, deliberately not
    // wireframe, since the network nodes and skills orbiters already use
    // wireframe and everything glowing the same way would flatten the scene.
    // Thicker tube radii than Phase 4 for a heavier, more load-bearing feel.
    const majorGeo = new THREE.TorusGeometry(majorRadius, 0.28, 8, 6);
    const minorGeo = new THREE.TorusGeometry(minorRadius, 0.18, 6, 6);

    const majorRings = new THREE.InstancedMesh(majorGeo, majorMaterial, ringCount);
    const minorRings = new THREE.InstancedMesh(minorGeo, minorMaterial, ringCount);

    const dummy = new THREE.Object3D();
    for (let i = 0; i < ringCount; i++) {
        dummy.position.set(0, ringCenterY, tunnelStart - i * ringSpacing);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        majorRings.setMatrixAt(i, dummy.matrix);

        // Offset by half a spacing interval so minor accent rings interleave
        // between the major structural rings instead of overlapping them.
        dummy.position.set(0, ringCenterY, tunnelStart - ringSpacing / 2 - i * ringSpacing);
        dummy.updateMatrix();
        minorRings.setMatrixAt(i, dummy.matrix);
    }
    majorRings.instanceMatrix.needsUpdate = true;
    minorRings.instanceMatrix.needsUpdate = true;
    scene.add(majorRings, minorRings);

    // 6 support struts running the tunnel's full length, aligned with the hex
    // ring's vertices (60° apart) so they visually connect ring to ring.
    const strutLength = tunnelStart - tunnelEnd;
    const strutGeo = new THREE.CylinderGeometry(0.08, 0.08, strutLength, 6);
    const struts = new THREE.InstancedMesh(strutGeo, strutMaterial, 6);
    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        dummy.position.set(
            Math.cos(angle) * majorRadius,
            ringCenterY + Math.sin(angle) * majorRadius,
            (tunnelStart + tunnelEnd) / 2
        );
        dummy.rotation.set(Math.PI / 2, 0, 0); // align the cylinder's Y axis with world Z
        dummy.updateMatrix();
        struts.setMatrixAt(i, dummy.matrix);
    }
    struts.instanceMatrix.needsUpdate = true;
    scene.add(struts);

    // --- Containment: ground the Guardian on a dais with a glowing rim ---
    const daisBase = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.9, 0.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x0a0e1a, metalness: 0.7, roughness: 0.4 })
    );
    daisBase.position.set(0, -1.79, 0); // bottom sits just above the floor (-2) to avoid z-fighting
    daisBase.castShadow = true;
    daisBase.receiveShadow = true;
    scene.add(daisBase);

    const daisRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.2, 0.05, 8, 32),
        new THREE.MeshStandardMaterial({
            color: 0x00f0ff, emissive: 0x00f0ff, emissiveIntensity: 1.2,
            metalness: 0.3, roughness: 0.3,
        })
    );
    daisRing.rotation.x = Math.PI / 2;
    daisRing.position.set(0, -1.58, 0);
    scene.add(daisRing);

    // --- Containment: a counter-rotating field ring housing the Reactor ---
    const containmentRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.1, 8, 40),
        new THREE.MeshStandardMaterial({
            color: 0x220033, emissive: 0xa855f7, emissiveIntensity: 0.8,
            metalness: 0.6, roughness: 0.3, transparent: true, opacity: 0.85,
        })
    );
    containmentRing.position.set(15, -2, -50); // matches loadReactor's position in models.js
    containmentRing.scale.set(1.5, 1.5, 1.5); // matches the reactor's 1.5x asymmetric-staging scale-up
    containmentRing.rotation.x = Math.PI / 2.4;
    containmentRing.userData = { isContainmentRing: true };
    scene.add(containmentRing);
    objects.push(containmentRing);

    // --- Containment: a static tether beam anchoring the Drone to the floor ---
    // Static rather than tracking the drone's live position — the hover bob is
    // only ±0.3 units against a 10-unit beam, not worth coupling to models.js.
    // Stretched from the Phase 4 height of 4 to 10 units to reach the drone's
    // new ceiling-height (y=8) overhead-sentinel position.
    const tetherBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.04, 10, 8, 1, true),
        new THREE.MeshBasicMaterial({
            color: 0x00f0ff, transparent: true, opacity: 0.25,
            blending: THREE.AdditiveBlending, depthWrite: false,
            side: THREE.DoubleSide, toneMapped: false,
        })
    );
    tetherBeam.position.set(-12, 3, -140); // x/z match loadDrone's position in models.js
    scene.add(tetherBeam);

    // --- Containment: glowing floor decals at the base of each pillar ---
    const decalMaterial = new THREE.MeshBasicMaterial({
        color: 0xff00ff, transparent: true, opacity: 0.5,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    pillarLayout.forEach(({ x, z }) => {
        const decal = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.4, 32), decalMaterial);
        decal.rotation.x = -Math.PI / 2;
        decal.position.set(x, -1.98, z);
        scene.add(decal);
    });
}

export function setupWorld(scene) {
    // 1. Lighting — Phase 5: near-pitch-black ambient, dim directional rim
    // light, and small localized point lights near each asset. The zones are
    // now 60-120 units apart, so darkness + fog is what actually hides the
    // next asset until the camera approaches it.
    const ambient = new THREE.AmbientLight(0xffffff, 0.05);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xa855f7, 0.4); // faint purple rim light
    dirLight.position.set(0, 10, 10);
    scene.add(dirLight);

    // Shadow frustum covers the hero + reactor zones (z=0 to z=-60), the two
    // nearest and most visible legs of the corridor. The drone/projects/portal
    // zones are far enough into the fog + low ambient that missing directional
    // shadows there isn't noticeable, and a frustum wide enough to cover all
    // 250 units at usable resolution isn't a trade worth making.
    dirLight.target.position.set(0, 0, -40);
    scene.add(dirLight.target);

    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(2048, 2048);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 150;
    dirLight.shadow.camera.left = -25;
    dirLight.shadow.camera.right = 25;
    dirLight.shadow.camera.top = 50;
    dirLight.shadow.camera.bottom = -50;
    dirLight.shadow.bias = -0.0015;

    const cyanLight = new THREE.PointLight(0x00f0ff, 1.2, 25);
    cyanLight.position.set(0, 5, 0); // Hero zone glow
    scene.add(cyanLight);

    const reactorLight = new THREE.PointLight(0xa855f7, 1.1, 25);
    reactorLight.position.set(15, 3, -50); // Reactor zone glow — matches the right-side anchor
    scene.add(reactorLight);

    const magentaLight = new THREE.PointLight(0xff00ff, 1.0, 30);
    magentaLight.position.set(0, 5, -90); // Projects zone bounce — centered on the pillar arc
    scene.add(magentaLight);

    const droneLight = new THREE.PointLight(0x00f0ff, 1.0, 25);
    droneLight.position.set(-12, 7, -140); // Drone zone glow — matches the overhead sentinel
    // Doubles as the drone's "sensor" — a slow intensity pulse reads as an
    // active scanning system instead of a static area light.
    droneLight.userData = { isSensorPulse: true, baseIntensity: 1.0, time: 0 };
    scene.add(droneLight);
    objects.push(droneLight);

    const portalLight = new THREE.PointLight(0x00f0ff, 1.0, 25);
    portalLight.position.set(0, 3, -200); // Portal zone glow
    scene.add(portalLight);
    // Point lights stay shadow-free by design: cube-map shadows on five point
    // lights across every mesh in the scene is a heavy cost we're not paying
    // until a dedicated performance pass; the directional light carries shadows.

    // Grid generation moved to bottom to span whole scene

    // Shared Materials
    const materialCyanSolid = new THREE.MeshStandardMaterial({
        color: 0x00f0ff, metalness: 0.8, roughness: 0.2, emissive: 0x008888,
    });
    const materialPurple = new THREE.MeshStandardMaterial({
        color: 0x8b5cf6, metalness: 0.5, roughness: 0.5, wireframe: true,
    });
    const materialLine = new THREE.LineBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.4 });

    zones.forEach(zone => {
        // --- HERO ZONE ---
        if (zone.name === 'hero') {
            // Geometric placeholders replaced by GLTF models configured at bottom of setupWorld
        }

        // --- REACTOR ZONE (Network Nodes) ---
        if (zone.name === 'reactor') {
            const nodeCount = 6;
            const nodes = [];
            const radius = 6;

            // Central Core
            const aboutCoreGeo = new THREE.OctahedronGeometry(0.8, 0);
            const aboutCore = new THREE.Mesh(aboutCoreGeo, materialPurple);
            aboutCore.position.set(0, 2, zone.z);
            aboutCore.castShadow = true;
            aboutCore.receiveShadow = true;
            aboutCore.userData = { isFloating: true, time: Math.random() * 100, floatSpeed: 0.02, initialY: 2 };
            scene.add(aboutCore);
            objects.push(aboutCore);
            nodes.push(aboutCore.position);

            // Surrounding Nodes
            for (let i = 0; i < nodeCount; i++) {
                const angle = (i / nodeCount) * Math.PI * 2;
                const nx = Math.cos(angle) * radius;
                const ny = 2 + (Math.random() - 0.5) * 3;
                const nz = Math.sin(angle) * radius;

                const nodeGeo = new THREE.SphereGeometry(0.3, 16, 16);
                const node = new THREE.Mesh(nodeGeo, materialCyanSolid);
                node.position.set(nx, ny, zone.z + nz);
                node.castShadow = true;
                node.receiveShadow = true;
                node.userData = { isFloating: true, time: Math.random() * 100, floatSpeed: 0.01 + Math.random() * 0.02, initialY: ny };
                scene.add(node);
                objects.push(node);
                nodes.push(node.position);

                // Lines to core
                const points = [aboutCore.position, node.position];
                const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
                const line = new THREE.Line(lineGeo, materialLine);
                scene.add(line);
                // Simple hack: line won't animate its endpoints in this basic setup without specific updates, which is fine for background fluff.
            }

            // Connect some outer nodes to each other
            for (let i = 1; i <= nodeCount; i++) {
                const nextIdx = (i % nodeCount) + 1;
                const points = [nodes[i], nodes[nextIdx]];
                const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
                const line = new THREE.Line(lineGeo, materialLine);
                scene.add(line);
            }
        }

        // --- PROJECTS ZONE (Holographic Database Corridor) ---
        if (zone.name === 'projects') {
            // Geometric placeholders replaced by GLTF pillars configured at bottom of setupWorld
        }

        // --- DRONE ZONE (Orbit System) ---
        if (zone.name === 'drone') {
            const centerGeo = new THREE.SphereGeometry(1, 16, 16);
            const center = new THREE.Mesh(centerGeo, materialPurple);
            center.position.set(0, 3, zone.z);
            center.castShadow = true;
            center.receiveShadow = true;
            scene.add(center);

            const orbits = 6;
            for (let i = 0; i < orbits; i++) {
                // Vary size and speed
                const size = 0.2 + Math.random() * 0.3;
                const radius = 2 + Math.random() * 4;
                const speed = (0.01 + Math.random() * 0.02) * (Math.random() > 0.5 ? 1 : -1);

                const orbGeo = new THREE.SphereGeometry(size, 16, 16);
                const orb = new THREE.Mesh(orbGeo, materialCyanSolid);

                // Start angle
                const angle = Math.random() * Math.PI * 2;
                orb.position.set(Math.cos(angle) * radius, 3, zone.z + Math.sin(angle) * radius);
                orb.castShadow = true;
                orb.receiveShadow = true;
                orb.userData = { isOrbital: true, angle, radius, speed, centerY: 3, centerZ: zone.z };

                scene.add(orb);
                objects.push(orb);
            }
        }

        // --- PORTAL ZONE (Secure Portal) ---
        if (zone.name === 'portal') {
            // Geometric placeholders replaced by GLTF portal configured at bottom of setupWorld
        }
    });

    // Fade grid with distance by using a fog in scene, but since grid is PlaneGeometry, 
    // it inherently fades into the fog we set up in scene.js
    // Let's make sure the grid is large enough
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#050510';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2; // thin, subtle lines instead of the old thick neon strokes

    ctx.beginPath();
    for (let i = 0; i <= 512; i += 64) {
        ctx.moveTo(i, 0); ctx.lineTo(i, 512);
        ctx.moveTo(0, i); ctx.lineTo(512, i);
    }
    ctx.stroke();

    const gridTexture = new THREE.CanvasTexture(canvas);
    gridTexture.wrapS = THREE.RepeatWrapping;
    gridTexture.wrapT = THREE.RepeatWrapping;
    // Tile density held at ~3 world units/tile (260/87 ≈ 120/40, matching the
    // original ratio) so tiles don't stretch. Shortened along with the corridor.
    gridTexture.repeat.set(40, 87);

    // Floor sized to span the shorter asymmetric-staging corridor, from the
    // hero zone (z=0) down past the portal zone (z=-200).
    const gridGeo = new THREE.PlaneGeometry(120, 260);
    const gridMat = new THREE.MeshStandardMaterial({
        color: 0x050510,
        map: gridTexture,
        emissiveMap: gridTexture,
        emissive: 0x00f0ff,
        emissiveIntensity: 0.1,
        roughness: 0.3,
        metalness: 0.8,
        transparent: true,
        opacity: 0.8 // Fading happens naturally via Scene Fog!
    });

    const neonFloor = new THREE.Mesh(gridGeo, gridMat);
    neonFloor.rotation.x = -Math.PI / 2;
    neonFloor.position.y = -2;
    // Recentered on the corridor's midpoint so the plane covers z=25 to z=-235.
    neonFloor.position.z = -105;
    neonFloor.receiveShadow = true;
    scene.add(neonFloor);

    buildEnvironment(scene);

    // Initialize Models
    loadGuardian(scene, objects);
    loadReactor(scene, objects);
    loadDrone(scene, objects);
    loadPillars(scene, objects);
    loadPortal(scene, objects);
}

export function updateWorld(delta) {
    // Every increment below was originally tuned as a fixed per-frame step at an
    // assumed 60fps. Multiplying by dt60 (delta scaled to a 60fps baseline) keeps
    // that same tuned motion speed while decoupling it from actual refresh rate —
    // without this, motion runs 2x too fast on a 144Hz display.
    const dt60 = delta * 60;

    objects.forEach((obj) => {
        // About / Generic floating
        if (obj.userData.isFloating) {
            obj.userData.time += obj.userData.floatSpeed * dt60;
            obj.position.y = obj.userData.initialY + Math.sin(obj.userData.time) * 0.4;
        }

        // Skills Orbiter
        if (obj.userData.isOrbital) {
            obj.userData.angle += obj.userData.speed * dt60;
            obj.position.x = Math.cos(obj.userData.angle) * obj.userData.radius;
            obj.position.z = obj.userData.centerZ + Math.sin(obj.userData.angle) * obj.userData.radius;
            // Add slight vertical wobble
            obj.position.y = obj.userData.centerY + Math.sin(obj.userData.angle * 2) * 0.5;
        }

        // GLTF Models Animations
        if (obj.userData.isDrone) {
            obj.userData.time += 0.05 * dt60; // Time accumulator for drone
            // Baseline raised to 8 (was 2) to match the overhead-sentinel elevation
            // set in models.js — this line runs every frame and would otherwise
            // silently pull the drone back down to the old height.
            obj.position.y = 8 + Math.sin(obj.userData.time) * 0.3;
            // Slow scanning yaw, much lower frequency than the hover bob, so it
            // reads as a deliberate sweep — a surveillance system, not a toy.
            obj.rotation.y = Math.sin(obj.userData.time * 0.35) * 0.5;
        }

        if (obj.userData.isSensorPulse) {
            obj.userData.time += 0.02 * dt60;
            obj.intensity = obj.userData.baseIntensity + Math.sin(obj.userData.time) * 0.4;
        }

        if (obj.userData.isReactor) {
            obj.rotation.y += 0.002 * dt60;
        }

        if (obj.userData.isPortal) {
            obj.rotation.z += 0.003 * dt60;
        }

        if (obj.userData.isContainmentRing) {
            // Counter-rotates independently of the reactor's own Y spin so it
            // reads as a separate magnetic containment field, not a stuck part.
            obj.rotation.z += 0.0025 * dt60;
        }
    });
}
