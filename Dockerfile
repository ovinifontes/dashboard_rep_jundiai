# Stage 1: Build
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Variáveis do Vite são injetadas em tempo de build.
# Configure no Easypanel como "Build Arguments" ou use .env no contexto.
ARG VITE_SHEET_VENDAS_URL
ARG VITE_SHEET_PARCELAS_URL
ARG VITE_SHEET_ATIVIDADE_URL
ENV VITE_SHEET_VENDAS_URL=$VITE_SHEET_VENDAS_URL
ENV VITE_SHEET_PARCELAS_URL=$VITE_SHEET_PARCELAS_URL
ENV VITE_SHEET_ATIVIDADE_URL=$VITE_SHEET_ATIVIDADE_URL

RUN npm run build

# Stage 2: Serve com nginx
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
