ARG NODE_VERSION=22

FROM node:${NODE_VERSION}-alpine

ENV NODE_ENV=development

WORKDIR /usr/src/app

# Спершу лише маніфести: шар із залежностями перебудовується тільки тоді,
# коли змінюються package*.json, а не при кожній правці коду.
COPY package.json package-lock.json ./
# Усі залежності, разом із devDependencies (там nodemon).
RUN npm ci

# Директорія для фото належить користувачу node, щоб сервер міг у неї писати.
# Іменований том, змонтований сюди, успадкує ці права при створенні.
RUN mkdir -p photos && chown node:node photos

# compose.yaml монтує код з диска поверх скопійованого (bind mount),
# тож зміни у файлах видно в контейнері без перезбирання образу.
COPY . .

# Запускати сервер не від root.
USER node

EXPOSE 8080 9229

# Аргументи командного рядка передає compose.yaml (command:).
CMD ["npx", "nodemon", "src/server.js"]
