FROM node:16.13.2

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY . .

COPY bin/docker-entrypoint.sh /

RUN chmod 755 /docker-entrypoint.sh

EXPOSE 3000

ENTRYPOINT ["sh", "/docker-entrypoint.sh"]