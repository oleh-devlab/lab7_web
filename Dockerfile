ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV=production

WORKDIR /usr/src/app

# Спершу лише маніфести: шар із залежностями перебудовується тільки тоді,
# коли змінюються package*.json, а не при кожній правці коду.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Директорія для фото належить користувачу node, щоб сервер міг у неї писати.
# Іменований том, змонтований сюди, успадкує ці права при створенні.
RUN mkdir -p photos && chown node:node photos

COPY . .

# Запускати сервер не від root.
USER node

EXPOSE 8080

# Аргументи командного рядка передає compose.yaml (command:).
CMD ["node", "src/server.js"]
