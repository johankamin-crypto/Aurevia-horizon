import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync as fs} from "node:fs";
import {isIndexableHost} from "../src/lib/seo.ts";
import {isDisallowed} from "../src/lib/realestate/sources.ts";

test("GARBA : inscription publique et référencement nécessitent leurs interrupteurs séparés",()=>{
 const auth=fs("src/app/login/actions.ts","utf8");
 assert.match(auth,/shouldCreateUser: optionalServerEnv\("PUBLIC_SIGNUP_ENABLED"\)==="true"/);
 assert.match(auth,/adult_terms/);
 assert.equal(isIndexableHost("https://horizon.aureviabuild.fr"),true);
 for(const host of ["https://aureviabuild.fr","https://horizon.evil.test","https://horizon.aureviabuild.fr:8080","https://preview.some-domain.test"])assert.equal(isIndexableHost(host),false);
 for(const f of ["src/app/layout.tsx","src/app/robots.ts","src/app/sitemap.ts"])assert.match(fs(f,"utf8"),/PUBLIC_INDEXING_ENABLED/);
});
test("GARBA : robot externe et e-mails nécessitent des feux verts distincts",()=>{
 assert.match(fs("src/lib/agent/availability.ts","utf8"),/AI_REAL_ESTATE_SCAN_ENABLED/);
 const robot=fs("src/lib/realestate/scan.ts","utf8");
 assert.match(robot,/redirect: "error"/);assert.match(robot,/if \(!robots\) return false/);
 assert.match(robot,/if \(!realEstateScanEnabled\(\)\) return \[\]/);
 const cron=fs("src/app/api/cron/[job]/route.ts","utf8");
 assert.match(cron,/OUTBOUND_EMAIL_ENABLED/);
 const billing=fs("src/lib/billing/checkout.ts","utf8");
 assert.match(billing,/MEDIATOR/);assert.match(billing,/BILLING_NOTICES_ENABLED/);assert.match(billing,/OUTBOUND_EMAIL_ENABLED/);
});
test("GARBA : robots groupes multi-agents, wildcard et ancre finale",()=>{
 const robots="User-agent: Other\nUser-agent: *\nDisallow: /investissements/*/secret\nDisallow: /private$\n";
 assert.equal(isDisallowed(robots,"/investissements/project/secret"),true);
 assert.equal(isDisallowed(robots,"/investissements/project/public"),false);
 assert.equal(isDisallowed(robots,"/private"),true);
 assert.equal(isDisallowed(robots,"/private-public"),false);
});
