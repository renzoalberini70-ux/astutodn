# Publicar ASTUTODN — Railway (backend + base) + Netlify (tienda + panel)

Resultado final:
- https://astutodn.com.ar → tienda (Netlify)
- https://panel.astutodn.com.ar → panel (Netlify)
- Backend + PostgreSQL → Railway (plan Hobby, USD 5/mes con 5 de uso incluidos)

La tienda y el panel le reenvían `/api/...` al backend, así que el backend NO necesita dominio propio:
se usa la dirección que da Railway (ej: `astutodn-api-production.up.railway.app`).

---

## 0. Subir el proyecto a GitHub (una sola vez)

1. Creá una cuenta en https://github.com y un repositorio **privado** llamado `astutodn`.
2. En VS Code abrí la carpeta `proyecto` → menú **Control de código fuente** → "Inicializar repositorio" →
   escribí un mensaje ("primera versión") → **Confirmar** → **Publicar rama** → elegí el repositorio privado.
3. Revisá en GitHub que **NO** aparezca `backend/secretos.bat` (está en `.gitignore`, no se sube).

Cada vez que cambies algo: Confirmar + Sincronizar. Railway y Netlify se actualizan solos.

---

## 1. Railway: base de datos + backend

1. Entrá a https://railway.com con tu cuenta de GitHub. Pasá al plan **Hobby**.
2. **New Project → Deploy PostgreSQL**. Queda un servicio llamado `Postgres`.
3. En el mismo proyecto: **New → GitHub Repo → astutodn**.
   - En el servicio nuevo → **Settings → Source → Root Directory**: `proyecto/backend`
   - Railway detecta el `Dockerfile` solo.
4. **Variables** del servicio del backend (Settings → Variables → Raw editor) — pegá y completá:

```
DB_URL=jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}
DB_USER=${{Postgres.PGUSER}}
DB_PASSWORD=${{Postgres.PGPASSWORD}}

JWT_SECRET=PEGAR_ACA_UNA_CLAVE_LARGA_ALEATORIA
ADMIN_EMAIL=email-del-dueño@gmail.com
ADMIN_PASSWORD=UNA_CONTRASEÑA_FUERTE
ADMIN_NOMBRE=Dueño ASTUTODN

CORS_ORIGINS=https://astutodn.com.ar,https://www.astutodn.com.ar,https://panel.astutodn.com.ar
TIENDA_URL=https://astutodn.com.ar

MP_ACCESS_TOKEN=APP_USR-...(el de PRODUCCIÓN de la cuenta de tu cliente)
MP_WEBHOOK_URL=https://DIRECCION-DE-RAILWAY/api/pagos/webhook
MP_NOMBRE_RESUMEN=ASTUTODN

SEED_ENABLED=false
```

   - `JWT_SECRET`: cualquier texto largo al azar (40+ caracteres). Ej: generalo en https://1password.com/password-generator
   - `SEED_ENABLED=false`: la tienda arranca vacía y tu cliente carga sus prendas desde el panel.
     Si querés que arranque con el catálogo de ejemplo, poné `true` en el primer deploy y después `false`.
5. **Settings → Networking → Generate Domain**. Copiá la dirección (ej: `astutodn-api-production.up.railway.app`)
   y completá `MP_WEBHOOK_URL` con `https://ESA-DIRECCION/api/pagos/webhook`.
6. **Settings → Usage → límite de gasto**: poné un tope (ej. USD 10) para que nunca cobre de más.
7. Probá: abrí `https://ESA-DIRECCION/api/categorias` → tiene que mostrar `[...]`.

> La contraseña del panel se crea con `ADMIN_PASSWORD` **la primera vez** que arranca la base vacía.

---

## 2. Netlify: tienda

1. https://app.netlify.com → **Add new site → Import from GitHub → astutodn**.
2. **Base directory**: `proyecto/tienda` (el resto lo toma del `netlify.toml`).
3. **Environment variables**:

```
API_URL=https://DIRECCION-DE-RAILWAY
NEXT_PUBLIC_WHATSAPP=5493456471442
NEXT_PUBLIC_CUIT=(cuando lo tengas)
NEXT_PUBLIC_EMAIL=(opcional)
```

4. Deploy. Probá la dirección `algo.netlify.app`: tiene que cargar el catálogo.

## 3. Netlify: panel

Igual que la tienda pero otro sitio:
- **Base directory**: `proyecto/admin`
- Variables:

```
API_URL=https://DIRECCION-DE-RAILWAY
NEXT_PUBLIC_TIENDA_URL=https://astutodn.com.ar
```

---

## 4. Dominio

1. Comprá `astutodn.com.ar` en https://nic.ar (con clave fiscal / Mi Argentina).
2. En Netlify, sitio de la **tienda** → Domain management → **Add domain** `astutodn.com.ar`
   → elegí **Netlify DNS**. Netlify te da 4 servidores (`dns1.p0X.nsone.net`, etc.).
3. En nic.ar → tu dominio → **Delegar** → pegá esos 4 servidores. Tarda de minutos a unas horas.
4. En el sitio del **panel** → Add domain → `panel.astutodn.com.ar` (como ya usás Netlify DNS, se configura solo).
5. HTTPS: Netlify lo activa solo cuando el dominio ya apunta.

---

## 5. Mercado Pago en producción

1. En https://www.mercadopago.com.ar/developers → tu aplicación → **Credenciales de producción**.
2. Copiá el **Access Token de producción** en Railway → `MP_ACCESS_TOKEN`.
3. En la aplicación → **Webhooks** → URL: la misma de `MP_WEBHOOK_URL`, evento **Pagos**.
4. Hacé una compra real chiquita para probar y después devolvela desde Mercado Pago.

---

## Checklist final

- [ ] `secretos.bat` no está en GitHub
- [ ] `ADMIN_PASSWORD` y `JWT_SECRET` cambiados (no `cambiar123`)
- [ ] Token de MP de **producción** (no el de prueba)
- [ ] Tope de gasto en Railway
- [ ] Compra de prueba con envío + transferencia + botón de arrepentimiento
- [ ] Railway → Postgres → **Backups** activados
