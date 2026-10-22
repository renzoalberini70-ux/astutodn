# ASTUTODN · Tienda online + panel del local

Proyecto con tres partes:

| Carpeta    | Qué es                                 | Tecnología                                         | Puerto |
|------------|----------------------------------------|----------------------------------------------------|--------|
| `backend/` | API, stock, fotos y login del admin     | Java 21 · Spring Boot 3 · PostgreSQL 16 · JWT      | 8080   |
| `tienda/`  | Tienda para el cliente final            | Next.js 14 · React 18 · Tailwind · Redux Toolkit · Axios | 3000 |
| `admin/`   | Panel para cargar productos, stock y fotos | Next.js 14 · React 18 · Tailwind · Redux Toolkit · Axios | 3001 |

Las **fotos se guardan dentro de PostgreSQL** (tabla `fotos`, columna `bytea`). Al subirlas, el backend
las reescala a 1800 px como máximo y las guarda en JPEG de alta calidad. Se sirven en `/api/fotos/{id}`
con caché de un año.

---

## Requisitos

- **Java 21** y **Maven 3.9+** (o abrir `backend/` con IntelliJ IDEA, que trae Maven)
- **Node.js 20+**
- **PostgreSQL 16**: con Docker (`docker compose up -d`) o instalado en la PC

## 1 · Base de datos

Con Docker, desde esta carpeta:

```bash
docker compose up -d
```

Sin Docker: creá una base `astutodn` con usuario `astutodn` y contraseña `astutodn`
(o cambiá las variables `DB_URL`, `DB_USER` y `DB_PASSWORD`).

Las tablas se crean solas al arrancar el backend (Flyway, `backend/src/main/resources/db/migration`).

## 2 · Backend

```bash
cd backend
mvn spring-boot:run
```

La primera vez:
- Crea el **usuario administrador**: `admin@astutodn.com` / `cambiar123` (cambialo con `ADMIN_EMAIL` y `ADMIN_PASSWORD`).
- Carga el **catálogo de ejemplo**: 28 productos con sus fotos desde `backend/seed/` (solo si la base está vacía).
  Para arrancar sin productos: `SEED_ENABLED=false`.

Variables de entorno útiles:

| Variable          | Por defecto                                   |
|-------------------|-----------------------------------------------|
| `DB_URL`          | `jdbc:postgresql://localhost:5432/astutodn`   |
| `DB_USER` / `DB_PASSWORD` | `astutodn` / `astutodn`               |
| `JWT_SECRET`      | (cambiar en producción, mínimo 32 caracteres) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@astutodn.com` / `cambiar123` |
| `CORS_ORIGINS`    | `http://localhost:3000,http://localhost:3001` |
| `SEED_ENABLED`    | `true`                                        |

## 3 · Tienda (cliente final)

```bash
cd tienda
cp .env.example .env.local   # opcional: número de WhatsApp para recibir pedidos
npm install
npm run dev                  # http://localhost:3000
```

## 4 · Panel del local

```bash
cd admin
cp .env.example .env.local
npm install
npm run dev                  # http://localhost:3001
```

Ingresá con el usuario administrador.

Las dos apps llaman a `/api/...` y Next lo reenvía al backend (`API_URL`, por defecto `http://localhost:8080`),
así que no hace falta configurar CORS en desarrollo.

---

## Cómo funciona el stock

- Cada producto tiene **colores**, y cada color tiene **stock por talle** (S a XXL, o 38 a 48 en pantalones).
- En la tienda:
  - **Nuevo**: los primeros 15 días desde la fecha de ingreso.
  - **Últimas unidades**: 3 o menos en total.
  - **Talle en 0**: tachado, no se puede elegir.
  - **Producto sin stock**: aparece al final con la etiqueta "Sin stock".
- **Ofertas**: si se carga un precio de oferta, se muestra tachado con el % de descuento y aparece en el filtro "Ofertas".
- **Ocultar** un producto lo saca de la tienda sin borrarlo.

## Pedidos

El carrito arma un resumen del pedido para copiar o mandar por WhatsApp (`NEXT_PUBLIC_WHATSAPP`) o Instagram.
Todavía **no descuenta stock ni cobra online**. El paso siguiente es registrar pedidos en la base y conectar Mercado Pago.

## API

| Método | Ruta                                   | Acceso  |
|--------|----------------------------------------|---------|
| GET    | `/api/categorias`                      | público |
| GET    | `/api/productos?categoria=&q=&talle=&familia=&precioMax=&oferta=&orden=` | público |
| GET    | `/api/productos/novedades?limite=8`    | público |
| GET    | `/api/productos/{slug}`                | público |
| GET    | `/api/fotos/{id}`                      | público |
| POST   | `/api/auth/login`                      | público |
| GET    | `/api/admin/resumen`                   | admin   |
| GET/POST | `/api/admin/productos`               | admin   |
| GET/PUT/DELETE | `/api/admin/productos/{id}`    | admin   |
| PATCH  | `/api/admin/productos/{id}/visible`    | admin   |
| PUT    | `/api/admin/colores/{colorId}/stock`   | admin   |
| POST   | `/api/admin/colores/{colorId}/fotos` (multipart `archivos`) | admin |
| PUT    | `/api/admin/colores/{colorId}/fotos/orden` | admin |
| DELETE | `/api/admin/fotos/{id}`                | admin   |

Las rutas de admin requieren el header `Authorization: Bearer <token>` que devuelve el login.

## Producción (resumen)

- Backend: `mvn package` → `java -jar target/astutodn-api-1.0.0.jar`, con `JWT_SECRET`, `ADMIN_PASSWORD`,
  `DB_*`, `SEED_ENABLED=false` y `CORS_ORIGINS` con los dominios reales.
- Tienda y admin: `npm run build && npm start`, con `API_URL` apuntando al backend.

## Pagos con Mercado Pago (Checkout Pro)

1. Pegá el **Access Token** en `backend\secretos.bat` (`set MP_ACCESS_TOKEN=...`). Ese archivo está en `.gitignore`: nunca se sube.
2. Levantá todo con `iniciar.bat`. Al aplicar la migración `V2__pedidos.sql` se crean las tablas `pedidos` y `pedido_items`.
3. Flujo: carrito → `/checkout` (datos + retiro/envío) → Mercado Pago → vuelve a `/checkout/resultado`.
   El backend consulta el pago en la API de Mercado Pago y, si está aprobado, marca el pedido **PAGADO** y descuenta el stock (una sola vez).
4. El panel tiene la sección **Pedidos**: marcar entregado, marcar pagado a mano o cancelar (cancelar devuelve el stock).

Variables (producción): `MP_ACCESS_TOKEN`, `TIENDA_URL=https://tu-dominio`, `MP_WEBHOOK_URL=https://api.tu-dominio/api/pagos/webhook`, `MP_NOMBRE_RESUMEN=ASTUTODN`.
Con `TIENDA_URL` en https, Mercado Pago vuelve solo a la tienda después de un pago aprobado.
