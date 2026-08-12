// Z-depths are paced to match index.html's fixed section order (hero, about,
// projects, skills, contact) — the scroll-driven camera moves at a constant
// rate through total document scroll, so each zone's Z must fall inside that
// section's ~1/5 slice of the scroll range or its content and the 3D scene
// desync (verified live: swapping drone/projects here fixed exactly that).
export const zones = [
    { name: "hero", z: 0 },        // hero section
    { name: "reactor", z: -60 },   // about section
    { name: "projects", z: -120 }, // projects section
    { name: "drone", z: -180 },    // skills section
    { name: "portal", z: -240 }    // contact section
];
