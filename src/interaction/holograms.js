import * as THREE from 'three';
import { gsap } from 'gsap';

const CANVAS_WIDTH = 512;
const CANVAS_HEIGHT = 320;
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

function drawCornerTicks(ctx, w, h) {
    const len = 22;
    ctx.strokeStyle = '#ff00ff';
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

function buildHologramCanvas(project) {
    const canvas = document.createElement('canvas');
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    const ctx = canvas.getContext('2d');

    // Glass panel backdrop
    ctx.fillStyle = 'rgba(5, 8, 20, 0.82)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Glowing cyan border
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 24;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
    ctx.shadowBlur = 0;

    drawCornerTicks(ctx, canvas.width, canvas.height);

    // Title
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 12;
    ctx.font = "bold 32px 'Orbitron', sans-serif";
    ctx.textBaseline = 'top';
    const afterTitleY = wrapText(ctx, project.title.toUpperCase(), 34, 32, canvas.width - 68, 36);
    ctx.shadowBlur = 0;

    // Stack line
    if (project.stack) {
        ctx.fillStyle = '#ff00ff';
        ctx.font = "600 18px 'Orbitron', sans-serif";
        ctx.fillText(project.stack.toUpperCase(), 34, afterTitleY + 6);
    }

    // Description
    ctx.fillStyle = '#e6e9ff';
    ctx.font = "17px 'Inter', sans-serif";
    wrapText(ctx, project.description || '', 34, afterTitleY + 40, canvas.width - 68, 24);

    return canvas;
}

function createHologramMesh(pillar) {
    const canvas = buildHologramCanvas(pillar.userData.project);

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
    return plane;
}

export function showHologram(pillar, scene) {
    let plane = pillar.userData.hologramMesh;
    if (!plane) {
        plane = createHologramMesh(pillar);
        scene.add(plane);
    }

    gsap.killTweensOf(plane.material);
    gsap.to(plane.material, { opacity: 1, duration: 0.4, ease: 'power2.out' });
}

export function hideHologram(pillar) {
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
