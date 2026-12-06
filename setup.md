git fetch origin integration/puzzle-total-testing
git switch --detach 3e197060c21c00ed36038a1a46e22f70db20631f
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
