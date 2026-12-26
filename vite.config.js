import { defineConfig } from "vite"

// GitHub Pages serves this repo from a /cyberpunk-security-portfolio/ subpath,
// but Vercel (see vercel.json) deploys the same "docs" build output to a root
// domain — Vercel sets process.env.VERCEL during its build, so use that to
// pick the right base instead of hardcoding the GH Pages subpath for both.
export default defineConfig({
    base: process.env.VERCEL ? "/" : "/cyberpunk-security-portfolio/",
    build: {
        outDir: "docs",
        emptyOutDir: true
    }
})