// Z-depths are paced to match index.html's fixed section order (hero, about,
// projects, skills, contact) — the scroll-driven camera moves at a constant
// rate through total document scroll, so each zone's Z must fall inside that
// section's ~1/5 slice of the scroll range or its content and the 3D scene
// desync.
//
// Asymmetric staging (per the latest brief) requested Drone at z=-90 and the
// Pillars/Projects arc at z=-135/-145 — shallower drone, deeper pillars. That
// ordering conflicts with the fixed DOM order above: "projects" (pillars) is
// section 3 and must be shallower than "skills" (drone), section 4. Swapped
// the two depths to keep DOM/3D sync intact; every X/Y offset, rotation, and
// scale from the brief is unchanged — see models.js.
export const zones = [
    { name: "hero", z: 0 },        // hero section
    { name: "reactor", z: -50 },   // about section
    { name: "projects", z: -90 },  // projects section (pillar arc)
    { name: "drone", z: -140 },    // skills section
    { name: "portal", z: -200 }    // contact section
];
