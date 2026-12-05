git fetch origin integration/player-experience-testing
git switch --detach 490141e16a4860f3b609b30e3b7d08a8d484846b
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173 --strictPort
