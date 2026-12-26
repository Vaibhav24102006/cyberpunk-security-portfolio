import * as THREE from 'three';
import { gsap } from 'gsap';

const CANVAS_WIDTH = 512;
const CANVAS_HEIGHT = 360;
const PANEL_HEIGHT = 2.2;

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let cursorY = y;

    words.forEach((word) => {
        const testLine = `${line}${word} `;
        if (ctx.measureText(testLine).width > maxWidth && line !== '') {
            ctx.fillText(line, x, cursorY);
            line = `${word} `;
            cursorY += lineHeight;
        } else {
            line = testLine;
        }
    });
    ctx.fillText(line, x, cursorY);
    return cursorY + lineHeight;
}

function drawCornerTicks(ctx, w, h, color) {
    const len = 22;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.shadowBlur = 0;

    const corners = [
        [[6, 6 + len], [6, 6], [6 + len, 6]],
        [[w - 6 - len, 6], [w - 6, 6], [w - 6, 6 + len]],
        [[w - 6, h - 6 - len], [w - 6, h - 6], [w - 6 - len, h - 6]],
        [[6 + len, h - 6], [6, h - 6], [6, h - 6 - len]],
    ];

    corners.forEach((pts) => {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.stroke();
    });
}

// selected=true (a deliberate click/tap, "pinned" open) draws a brighter
// magenta frame + an explicit status tag so it reads as a distinct state
// from the transient cyan hover preview — not just a color swap.
function buildHologramCanvas(project, selected) {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    const ctx = canvas.getContext('2d');
    const frameColor = selected ? '#ff00ff' : '#00f0ff';

    // Glass panel backdrop
    ctx.fillStyle = 'rgba(5, 8, 20, 0.86)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Glowing border — color signals the state (see above)
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 4;
    ctx.shadowColor = frameColor;
    ctx.shadowBlur = 24;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.shadowBlur = 0;

    drawCornerTicks(ctx, canvas.width, canvas.height, frameColor);

    // Status tag, top-right
    ctx.fillStyle = frameColor;
    ctx.font = "700 13px 'Orbitron', sans-serif";
    ctx.textAlign = 'right';
    ctx.fillText(selected ? 'SELECTED' : 'PREVIEW', canvas.width - 22, 30);
    ctx.textAlign = 'left';

    // Title
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 12;
    ctx.font = "bold 26px 'Orbitron', sans-serif";
    ctx.textBaseline = 'top';
    let cursorY = wrapText(ctx, project.title.toUpperCase(), 34, 32, canvas.width - 68, 30);
    ctx.shadowBlur = 0;

    // Org / context line
    if (project.org) {
        ctx.fillStyle = '#8899aa';
        ctx.font = "13px 'Inter', sans-serif";
        cursorY = wrapText(ctx, project.org, 34, cursorY, canvas.width - 68, 18) + 4;
    }

    // Stack line
    if (project.stack) {
        ctx.fillStyle = '#ff00ff';
        ctx.font = "600 15px 'Orbitron', sans-serif";
        ctx.fillText(project.stack.toUpperCase(), 34, cursorY);
        cursorY += 26;
    }

    // Description
    ctx.fillStyle = '#e6e9ff';
    ctx.font = "15px 'Inter', sans-serif";
    cursorY = wrapText(ctx, project.description || '', 34, cursorY + 4, canvas.width - 68, 21) + 6;

    // Real-link footer — only rendered when a genuine URL exists, never a
    // fabricated placeholder. Clickable equivalents live in the HTML project
    // panel (see index.html); this is a readable preview, not a hit target.
    if (project.link || project.demo) {
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(34, cursorY);
        ctx.lineTo(canvas.width - 34, cursorY);
        ctx.stroke();
        cursorY += 16;

        ctx.fillStyle = '#00f0ff';
        ctx.font = "600 12px 'Orbitron', sans-serif";
        const parts = [];
        if (project.link) parts.push('SOURCE AVAILABLE');
        if (project.demo) parts.push('LIVE DEMO AVAILABLE');
        ctx.fillText(parts.join('   ·   '), 34, cursorY);
    }

    return canvas;
}

function createHologramMesh(pillar, selected) {
    const canvas = buildHologramCanvas(pillar.userData.project, selected);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
    });

    const aspect = canvas.width / canvas.height;
    const geometry = new THREE.PlaneGeometry(PANEL_HEIGHT * aspect, PANEL_HEIGHT);
    const plane = new THREE.Mesh(geometry, material);
    plane.renderOrder = 10; // draw after opaque scene geometry, on top of the pillar

    const anchor = pillar.userData.hologramAnchor || pillar.position;
    plane.position.copy(anchor);

    pillar.userData.hologramMesh = plane;
    pillar.userData.hologramSelected = selected;
    return plane;
}

// selected=true is a deliberate click/tap pin (see raycaster.js's tap
// detection) and redraws the panel in its "SELECTED" state; hover preview
// (selected=false, the default) keeps the original cyan "PREVIEW" framing.
export function showHologram(pillar, scene, selected = false) {
    let plane = pillar.userData.hologramMesh;

    // Rebuild the texture if the selection state changed since it was last
    // drawn — canvas rebuilds are cheap and only happen on state transitions,
    // never per-frame.
    if (plane && pillar.userData.hologramSelected !== selected) {
        scene.remove(plane);
        plane.geometry.dispose();
        plane.material.map.dispose();
        plane.material.dispose();
        plane = null;
    }

    if (!plane) {
        plane = createHologramMesh(pillar, selected);
        scene.add(plane);
    }

    gsap.killTweensOf(plane.material);
    gsap.to(plane.material, { opacity: 1, duration: 0.4, ease: 'power2.out' });
}

export function hideHologram(pillar) {
    if (!pillar) return;
    const plane = pillar.userData.hologramMesh;
    if (!plane) return;

    gsap.killTweensOf(plane.material);
    gsap.to(plane.material, { opacity: 0, duration: 0.3, ease: 'power2.in' });
}

// Keeps every spawned hologram plane billboarded to the camera every frame —
// required here since the scroll-driven camera never stops moving.
export function updateHolograms(camera, pillars) {
    pillars.forEach((pillar) => {
        const plane = pillar.userData.hologramMesh;
        if (plane) plane.quaternion.copy(camera.quaternion);
    });
}
