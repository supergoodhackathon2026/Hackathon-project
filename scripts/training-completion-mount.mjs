// Exercise production completion callbacks through real browser controls.
// Retain the historical CLI guard; this entry point never rewrites application source.
if(!process.argv.includes("--test-only"))throw Error("Run only as a browser regression test");
process.env.TRAINING_COMPLETION_MOUNT="1";
await import("./training-browser.mjs");
