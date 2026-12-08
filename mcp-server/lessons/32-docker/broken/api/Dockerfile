# The task API as a container image. Build: docker build -t task-api .   Run: docker compose up
FROM node:22
WORKDIR /app
COPY . .
RUN npm install
CMD ["npm", "start"]
