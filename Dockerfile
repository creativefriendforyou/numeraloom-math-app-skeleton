FROM node:20-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 51030
CMD ["npm","run","start","--","--port","51030","--hostname","0.0.0.0"]
