import { readFileSync,writeFileSync } from "node:fs";
let bp=null;
try {
 bp=JSON.parse(readFileSync(new URL("../blueprint/plutus.json",import.meta.url),"utf8"));
} catch(e) {
 if(e.code!=="ENOENT")throw e;
 console.warn("Missing blueprint. Run just build-on-chain in the project root and rebuild to enable transactions.");
}
writeFileSync("blueprint.generated.ts","export default "+JSON.stringify(bp)+";\n");
