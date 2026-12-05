// Disposable CI checkout only. Extend RD3's exact refined campaign browser
// regression instead of duplicating the full campaign or touching its branch.
import {readFile,writeFile} from "node:fs/promises";
if(!process.argv.includes("--test-only"))throw Error("Use only in a disposable CI checkout");
const path="scripts/hands-on-browser.mjs";
let source=await readFile(path,"utf8");
function insert(anchor,extra){
  if(source.split(anchor).length!==2)throw Error("Missing unique refined browser anchor: "+anchor);
  source=source.replace(anchor,anchor+"\n"+extra);
}
insert('   await click("Next step");await visible(tutorial.getByRole("heading",{name:"Open an application"}));',`   await click("Pause tutorial");await visible(btn("Resume tutorial"));
   await app("Identity desk");await page.locator(".wsd-app").filter({hasText:"Desktop"}).click();
   await visible(btn("Resume tutorial"));await click("Resume tutorial");
   await visible(tutorial.getByRole("heading",{name:"Open an application",exact:true}));
   await page.reload();await click("Continue Game");
   await visible(btn("Resume tutorial"));await click("Resume tutorial");
   await visible(tutorial.getByRole("heading",{name:"Open an application",exact:true}));
   console.log("PASS tutorial paused step survives app navigation and reload");`);
insert(' await app("Identity desk");\n const logs=page.getByRole("region",{name:"Authentication log viewer"});',` const help=logs.locator(".identity-help");await help.locator("summary").click();
 await visible(help.getByText("Authentication and authorization",{exact:true}));
 await help.locator("summary").click();
 assert.equal(await help.getAttribute("open"),null);`);
insert(' await click("Inspect linked session");await visible(page.locator(\'[data-session-id="tablet"].identity-selected\'));',` const selectedSession=page.locator('[data-session-id="tablet"].identity-selected');
 assert.equal(await selectedSession.evaluate(el=>document.activeElement===el),true);
 await click("View linked sign-in · Tablet browser");
 await visible(logs.getByRole("article",{name:"Selected authentication event"}));
 assert.equal(await logs.getByRole("article",{name:"Selected authentication event"}).evaluate(el=>document.activeElement===el),true);
 await shot("identity-event-detail",".identity-event");
 console.log("PASS linked event/session round trip and keyboard focus");`);
insert(' await app("Identity desk");await click("Accounts");await click("Reset credentials");',` await visible(page.locator('.identity-feedback[data-feedback="changed"]'));
 await visible(page.getByText(/Credentials rotated.*Existing sessions were not revoked/));
 await shot("identity-credential-feedback",".identity-feedback");`);
insert(' await app("Identity desk");await click("Accounts");await click("Disable account");',` await visible(page.locator('.identity-feedback[data-feedback="interruption"]'));
 await shot("identity-account-interruption",".identity-feedback");`);
insert(' await click("Restore owner access · Tablet browser");await visible(page.getByText(/No change applied: Owner confirmation/));',` await visible(page.locator('.identity-feedback[data-feedback="rejected"]'));await shot("identity-rejected-restore",".identity-feedback");`);
insert(' await click("Recovery");await assertStatus(recovery,"attention");await click("Sessions");await click("Restore owner access · Managed laptop");',` await visible(page.locator('.identity-feedback[data-feedback="restored"]'));
 console.log("PASS confirmed action feedback: change, interruption, rejection and restored access");`);
insert(' await choose("Mailbox authentication","Passkey");await choose("DocSort Demo","Revoked");',` await visible(page.locator('.identity-feedback[data-feedback="interruption"]'));
 await visible(grantPanel.getByText(/application no longer has access/i));
 await app("Identity desk");await click("Security settings");
 await visible(page.getByText("See Application grants",{exact:true}));
 await app("Application grants");
 console.log("PASS permission receipt and no stale mailbox authentication display");`);
insert(' await choose("Calendar Desk","Full mailbox");await assertStatus("Approved calendar sync works","invalidated");',` await visible(page.locator('.identity-feedback[data-feedback="changed"]'));
 await shot("identity-grant-scope-change",".identity-feedback");`);
await writeFile(path,source);
console.log("Added final identity regressions to disposable refined browser script");
