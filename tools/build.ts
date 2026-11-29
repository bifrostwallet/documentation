import { buildSite } from "../src/build.js";

// Run from the repository root (`./yarn build` does).
const { pages } = buildSite(process.cwd());
console.log(`Built ${pages.size} pages into build/`);
