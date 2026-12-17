FROM node:24.23.0-bookworm@sha256:9a870218441ce75f25e49dff2ab2a8eefd47004b77da810b4b51986adf4cffcc
RUN npx --yes playwright@1.66.0 install-deps chromium && rm -r /var/lib/apt/lists/*
