import { buildSite } from "../src/build.js";

const { pages } = buildSite(process.cwd());
console.log(`Built ${pages.size} pages into build/`);
