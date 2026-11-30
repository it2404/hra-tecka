
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm install --omit=dev

COPY server.js index.html style.css game.js ./

EXPOSE 3000

CMD ["node", "server.js"]
