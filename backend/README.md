# ChifaWok API

Backend REST de ChifaWok con NestJS, TypeScript, Prisma y PostgreSQL. Angular consume la carta,
los pedidos, los clientes, la autenticación y las sesiones de Mei en modo conectado.

## Stack

| Capa | Tecnologia |
|---|---|
| Framework | NestJS 10 (modulos, DI, guards, pipes) |
| Lenguaje | TypeScript |
| Base de datos | PostgreSQL 16 |
| ORM / migraciones | Prisma |
| Autenticacion | JWT (passport-jwt) + bcrypt |
| Validacion | class-validator / class-transformer |
| Documentacion | Swagger / OpenAPI (`/api/v1/docs`) |
| Rate limiting | @nestjs/throttler |
| Contenedores | Docker + docker-compose (Postgres + pgAdmin) |

## Requisitos previos

- Node.js 20+ (el repo usa Node 24 localmente; Nest 10 soporta ambos).
- Docker Desktop (recomendado) **o** una instancia local de PostgreSQL.

## Puesta en marcha

```bash
cd backend
npm ci

# 1. Copiar variables de entorno y ajustar si es necesario
copy .env.example .env   # En PowerShell: Copy-Item .env.example .env
npm run prisma:generate

# 2. Levantar PostgreSQL (y pgAdmin opcional) con Docker
docker compose up -d

# 3. Crear las tablas a partir del esquema Prisma
npm run prisma:migrate:deploy

# 4. Cargar los datos de demostracion (carta, pedidos, clientes, cuentas demo)
npm run seed

# 5. Levantar la API en modo desarrollo
npm run start:dev
```

La API queda en `http://localhost:3000/api/v1` y la documentacion interactiva en
`http://localhost:3000/api/v1/docs`.

Si prefieres usar el PostgreSQL que ya tienes instalado localmente en Windows en vez de Docker,
edita `DATABASE_URL` en `.env` con tu usuario/clave/puerto reales y sigue desde el paso 3.
Si Docker debe usar otro puerto local, define `POSTGRES_PORT` en `.env` y actualiza el
puerto de `DATABASE_URL` para que coincida.

Si la base ya contiene las tablas originales pero no tiene historial de Prisma Migrate,
comprueba que coincide con la migración inicial. Después marca esa migración como aplicada
con `npx prisma migrate resolve --applied 20261203000000_init` y continúa con
`npm run prisma:migrate:deploy`.

## Variables de entorno (`.env`)

Para alojar Angular y NestJS juntos, usa `compose.production.yaml` desde la raíz.
La aplicación sirve la web y la API en el puerto interno 3000. PostgreSQL guarda sus
datos en el volumen `chifawok_postgres` y se conecta por la red interna de Compose.

- Configura `CHIFAWOK_DB_PASSWORD` y `CHIFAWOK_JWT_SECRET` por separado con valores aleatorios
  hexadecimales de al menos 32 bytes.
- Opcionalmente, configura `CHIFAWOK_ADMIN_EMAIL` y `CHIFAWOK_ADMIN_PASSWORD` para crear
  la cuenta administradora inicial. La contraseña debe tener de 16 a 72 bytes.
- El servicio de migraciones prepara el esquema y carga la carta sin crear cuentas demo.
- La prueba privada se sirve en `127.0.0.1:18080` por defecto. En Coolify, asocia el
  dominio autorizado al servicio `app` y al puerto `3000`.
- El servicio `respaldo` genera un `pg_dump` de la base completa en
  `/mnt/backups/databases/chifawok`. Define `CHIFAWOK_BACKUP_DIR` para usar otra ruta.
  El archivo contiene esquema, catálogo, usuarios, clientes, pedidos y sesiones
  guardadas en la base. El código se conserva en Git y los secretos de Compose se
  administran por separado.

| Variable | Uso |
|---|---|
| `DATABASE_URL` | Cadena de conexion a PostgreSQL. |
| `PORT` | Puerto HTTP de la API (por defecto 3000). |
| `API_PREFIX` | Prefijo de todas las rutas (`api/v1`). |
| `CORS_ORIGINS` | Origenes permitidos, separados por coma (incluye `http://localhost:4200` para el Angular). |
| `JWT_SECRET` | Secreto de firma de los tokens. Cambialo en produccion. |
| `JWT_EXPIRES_IN` | Expiracion del token (`8h` por defecto). |
| `BCRYPT_SALT_ROUNDS` | Costo del hash de contrasenas. |

## Scripts disponibles

| Comando | Que hace |
|---|---|
| `npm run start:dev` | Servidor en modo watch. |
| `npm run build` / `npm run start:prod` | Compilacion y arranque de produccion. |
| `npm run prisma:migrate` | Crea/aplica una migracion en desarrollo. |
| `npm run prisma:migrate:deploy` | Aplica migraciones ya generadas (CI/CD, produccion). |
| `npm run prisma:studio` | Explorador visual de la base de datos. |
| `npm run seed` | Carga los datos de demostracion. |
| `npm run seed:carta` | Agrega los productos de ejemplo de la carta ampliada y conserva los productos existentes. |
| `npm run db:reset` | Reinicia la base de datos (borra todo y vuelve a migrar). |
| `npm test` / `npm run test:e2e` | Pruebas unitarias / end-to-end con Jest. |
| `npm run lint` | ESLint. |

## Modelo de datos

`prisma/schema.prisma` define, con sus relaciones e indices:

- **Categoria** - **Producto** (carta e inventario, sinonimos de voz para Mei).
- **Usuario** (cuentas de acceso, password con bcrypt) - **Cliente** (directorio / CRM, perfil de voz).
- **Pedido** - **DetallePedido** (lineas del pedido, referencian el producto vendido).
- **SesionVoz** (transcripcion y respuesta de Mei) enlazada opcionalmente a un **Pedido**.

Todos los estados (`EstadoPedido`, `TipoEntrega`, `OrigenPedido`, `RolUsuario`, `NivelCliente`,
`CanalCliente`, `EstadoSesionVoz`) son enums de PostgreSQL, por lo que valores invalidos quedan
rechazados a nivel de base de datos, no solo de aplicacion.

## Endpoints principales

| Metodo | Ruta | Descripcion | Acceso |
|---|---|---|---|
| POST | `/api/v1/auth/login` | Inicio de sesion, devuelve JWT. | Publico |
| POST | `/api/v1/auth/registro` | Registro de comensal. | Publico |
| GET | `/api/v1/productos` | Carta con filtros `buscar`, `idCategoria`, `disponible`, `destacado`. | Publico |
| POST/PATCH/DELETE | `/api/v1/productos/:id` | Gestion de productos. | ADMIN |
| GET | `/api/v1/categorias` | Catalogo de categorias. | Publico |
| GET | `/api/v1/clientes` | Directorio con busqueda y filtro por nivel. | ADMIN |
| POST | `/api/v1/pedidos` | Crea un pedido (transaccion: valida stock, calcula IGV, descuenta inventario, actualiza CRM). | Usuario autenticado |
| GET | `/api/v1/pedidos/kds` | Tablero del Monitor de Pedidos (nuevos / en cocina / listos). | ADMIN |
| PATCH | `/api/v1/pedidos/:id/estado` | Cambia el estado de un pedido (incluye cancelacion con motivo). | ADMIN |
| GET | `/api/v1/sesiones-voz/metricas` | Metricas de Mei: confianza media, duracion, conversion, platos mas pedidos. | ADMIN |

Swagger (`/api/v1/docs`) documenta el resto de rutas, DTOs y respuestas con ejemplos.

## Seguridad implementada

- Contrasenas con `bcrypt` (nunca en texto plano ni en logs).
- JWT con expiracion configurable; rutas administrativas protegidas por `JwtAuthGuard` + `RolesGuard`.
- Validacion estricta de entrada (`whitelist` + `forbidNonWhitelisted`) en cada DTO.
- Cabeceras HTTP endurecidas con `helmet` y CORS restringido a los origenes configurados.
- Rate limiting global (`@nestjs/throttler`) y limites mas estrictos en login/registro.
- Los identificadores de recursos se consultan siempre con el `id`, nunca se exponen las tablas completas de Prisma sin filtrar.
