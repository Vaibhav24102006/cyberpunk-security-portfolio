import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { zones } from '../world/zones.js';
import { guardianBounds } from '../world/models.js';

gsap.registerPlugin(ScrollTrigger);

export function setupScroll(camera, scene) {
    // Single source of truth for initial camera placement (scene.js no longer sets this).
    camera.position.set(0, 3, 8);
    camera.rotation.set(0, 0, 0);

    // Z-axis scroll bound based on zones map. Stops 8 units short of the final
    // zone (the portal) rather than overshooting past it — at the old, much
    // smaller zone spacing, overshooting by a few units barely mattered, but at
    // the Phase 5 scale + fog density it left the camera looking past the
    // portal into empty fog instead of framing it.
    const maxZ = zones[zones.length - 1].z + 8;

    // Continuous cinematic camera drift based on scroll position
    gsap.to(camera.position, {
        z: maxZ,
        ease: "power1.inOut",
        scrollTrigger: {
            trigger: "main",
            start: "top top",
            end: "bottom bottom",
            scrub: 1.5,
            onUpdate: (self) => {
                // Continuous drift connected to Z position
                const currentZ = camera.position.z;
                camera.position.x = Math.sin(currentZ * 0.15) * 2;

                const baselineY = 4 + Math.sin(currentZ * 0.08) * 0.5;

                // Arc up and over the Guardian monument (hero zone, z=0) instead of
                // flying straight through its mesh. guardianBounds.top is measured
                // from the model's real bounding box once it loads, so the clearance
                // always matches the actual asset instead of a guessed constant.
                const clearanceY = guardianBounds.top + 1.5;
                const guardianProximity = Math.exp(-((currentZ / 6) ** 2)); // ~1 at z=0, ~0 beyond +-12
                camera.position.y = baselineY + (clearanceY - baselineY) * guardianProximity;

                // Keep the camera looking slightly forward
                camera.rotation.y = Math.sin(currentZ * 0.05) * 0.1;
                camera.rotation.x = Math.sin(currentZ * 0.03) * 0.05;

                // Pan right as the camera passes the Reactor (right-side anchor,
                // x=15, z=-50): a gaussian bias on rotation.y peaking at z=-50,
                // the same falloff technique used for the Guardian fly-over above,
                // just wider (sigma=15) for a slower, more deliberate pan than the
                // Guardian's reactive avoidance arc.
                const reactorProximity = Math.exp(-(((currentZ + 50) / 15) ** 2));
                camera.rotation.y += -0.18 * reactorProximity;
            }
        }
    });

    // UI Panel Fade-ins
    const sections = document.querySelectorAll('.panel');
    sections.forEach((section) => {
        gsap.fromTo(section,
            { opacity: 0, scale: 0.95 },
            {
                opacity: 1,
                scale: 1,
                duration: 1,
                ease: "power2.out",
                scrollTrigger: {
                    trigger: section,
                    start: "top 75%",
                    end: "bottom 25%",
                    toggleActions: "play reverse play reverse",
                }
            }
        );
    });
}
