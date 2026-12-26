// Sourced from Vaibhav's actual resume (Vaibhav_Jain_Updated_Resume_v3_Bug_Bounty.pdf)
// and this repo itself. No invented links, metrics, or outcomes — `link`/`demo`
// are omitted entirely (not "#") when no real URL exists, and holograms.js /
// index.html only render a CTA when the field is present.
//
// The first 3 entries are the ones physically represented as 3D pillars (see
// pillarLayout in models.js) — kept to the most concrete, security-relevant
// work. The rest still appear in the HTML "Threat Analysis" panel.
export const projectsData = [
    {
        title: "AI-Assisted Cyber Crime Complaint Analysis System",
        org: "Rajasthan Police Headquarters, Cyber Crime Branch",
        stack: "Python, Offline OCR, Entity Extraction",
        description: "Built during a government cybersecurity internship — structured cyber-complaint analysis, offline OCR processing, and entity extraction for investigator-ready reporting."
    },
    {
        title: "OSINT-Based Cyber Investigation Support Tool",
        org: "Cyber Cell, Police Commissionerate Agra",
        stack: "Python, OSINT",
        description: "Built during a government cybersecurity internship — processes phone numbers, emails, and IP addresses to support structured intelligence gathering for investigators."
    },
    {
        title: "Cyberpunk Security Lab",
        org: "Personal project — this site",
        stack: "Three.js, WebGL, GSAP, Vite",
        description: "This interactive 3D cyber-defense-lab portfolio itself — GLTF/Draco pipeline, custom shader-driven post-processing, and a scroll-driven cinematic camera system.",
        link: "https://github.com/Vaibhav24102006/cyberpunk-security-portfolio",
        demo: "https://vaibhav24102006.github.io/cyberpunk-security-portfolio/"
    },
    {
        title: "Photo Forensics Tool",
        org: "Personal project — in development",
        stack: "Digital Image Forensics",
        description: "A digital image forensics tool to detect metadata tampering and manipulation anomalies for digital evidence validation."
    },
    {
        title: "Angle Bot",
        org: "Personal project — in development",
        stack: "AI-assisted Security Analysis",
        description: "An AI-assisted cybersecurity analysis tool for structured vulnerability assessment and web security insight generation."
    },
    {
        title: "Fit India",
        org: "Personal project",
        stack: "Web Application",
        description: "AI-powered health platform built with secure web architecture, structured authentication, and backend validation."
    },
    {
        title: "Oasis",
        org: "Personal project",
        stack: "Web Application",
        description: "A gamer's e-commerce platform — database-driven web application implementing structured data handling and secure development practices."
    }
];
