# =========================================================
#  Étape 1 : compilation de l'application Angular
# =========================================================
FROM node:22 AS build
WORKDIR /app

# Dépendances (le .npmrc porte legacy-peer-deps=true)
COPY package*.json ./
COPY .npmrc ./
RUN npm ci --legacy-peer-deps || npm install --legacy-peer-deps

# Code source + build de production
COPY . .
RUN npm run build

# =========================================================
#  Étape 2 : service statique via nginx (léger)
# =========================================================
FROM nginx:alpine
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Le build Angular (application builder) sort dans dist/<projet>/browser
COPY --from=build /app/dist/futurekawa-front/browser /usr/share/nginx/html
EXPOSE 80
