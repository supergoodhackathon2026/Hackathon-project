cd ~/Desktop

git clone --branch integration/total-testing --single-branch https://github.com/supergoodhackathon2026/Hackathon-project.git

cd Hackathon-project

git switch --detach 97b36d6152f2c8c177222507ba719f5b67135c3e

npm ci

npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
