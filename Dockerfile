ARG NODE_VERSION=22

# Спільна основа для обох образів.
FROM node:${NODE_VERSION}-alpine AS base

WORKDIR /usr/src/app

# Спершу лише маніфести: шар із залежностями перебудовується тільки тоді,
# коли змінюються package*.json, а не при кожній правці коду.
COPY package.json package-lock.json ./

# Директорія для фото належить користувачу node, щоб сервер міг у неї писати.
# Іменований том, змонтований сюди, успадкує ці права при створенні.
RUN mkdir -p photos && chown node:node photos

# Образ для розробки: з devDependencies, серед яких nodemon.
# compose.yaml монтує код з диска поверх скопійованого (bind mount),
# тож зміни у файлах видно в контейнері без перезбирання образу.
FROM base AS dev
ENV NODE_ENV=development
RUN npm ci
COPY . .
USER node
EXPOSE 8080 9229
# Аргументи командного рядка передає compose.yaml (command:).
CMD ["npx", "nodemon", "src/server.js"]

# Робочий образ: лише залежності з dependencies, без nodemon.
# Збирається командою docker build --target prod .
FROM base AS prod
ENV NODE_ENV=production
RUN npm ci --omit=dev
COPY . .
# Запускати сервер не від root.
USER node
EXPOSE 8080
CMD ["node", "src/server.js"]
