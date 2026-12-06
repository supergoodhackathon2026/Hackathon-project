// Integration now mounts the actual shared guide. No test-only source mutation.
import {readFile} from "node:fs/promises";
const desk=await readFile("src/operations/OperationsDesk.tsx","utf8");
const doc=await readFile("src/education/TicketDocumentation.tsx","utf8");
if(!desk.includes("<TicketDocumentation")||!doc.includes("<TicketGuidance"))throw Error("Missing actual guidance mount");
