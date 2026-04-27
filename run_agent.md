# 1. Subir os containers

docker compose up -d

# 2. Instalar dependências (na raiz do monorepo)

npm install

# 3. Aplicar migration do Prisma

npx dotenv-cli -e .env -- prisma migrate deploy

# 4. Popular o Neo4j

npm run seed:neo4j

# 5. Subir a API

npm run dev
