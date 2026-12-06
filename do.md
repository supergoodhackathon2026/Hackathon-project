git status
git fetch origin integration/help-desk-total-testing
git switch --detach d462ea30182b6274bdb2f54ae25201a7786f0a4b
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
