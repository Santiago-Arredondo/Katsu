# Katsu · Gestión

Aplicación interna para gestionar **Katsu Sushi & Poke**: pedidos y punto de venta, mapa de mesas, vista de cocina, menú con recetas, inventario de insumos y equipo con roles. Es responsive: funciona en el computador de caja, en una tablet en cocina y en el celular de los meseros.

## Funcionalidades

| Módulo | Qué hace |
| --- | --- |
| **Inicio** | Ventas del día, número de pedidos, ticket promedio, pedidos en curso, productos más vendidos e insumos por reabastecer. |
| **Pedidos / punto de venta** | Pedidos para mesa, para llevar o a domicilio, con notas por producto, medio de pago y valor del domicilio. Historial con filtros por estado y paginación. |
| **Mesas** | Mapa del salón por zonas (Salón, Barra, Terraza…) con cada mesa libre, ocupada o reservada, el tiempo que lleva ocupada, el valor de su cuenta y los pedidos en cocina o listos para llevar. Se actualiza solo cada 20 s. Desde una mesa se toman pedidos, se ocupa sin pedido, se reserva a nombre de alguien y se cierra la cuenta. |
| **Cocina** | Tablero Pendiente → En preparación → Listo, con el tiempo de espera de cada pedido. Se actualiza solo cada 15 s. |
| **Menú** | Categorías, productos, precios, disponibilidad (agotado/disponible) y **receta por porción** (p. ej. 150 g de arroz, 60 g de salmón, 1 lámina de nori), visible en la lista del menú, con costo estimado y margen bruto. Los productos se archivan sin perder el historial de ventas. |
| **Inventario** | Insumos medidos en gramos, mililitros o unidades, con decimales (½ lámina de nori, 2,5 g de ajonjolí). Compras, mermas y ajustes en **g, kg, libras, ml, litros, galones o la presentación del proveedor** ("Bulto 25 kg", "Paquete x 50"). Costo por kg, L o unidad, con promedio ponderado. Alertas de stock mínimo, historial de movimientos y valor del inventario. |
| **Equipo y perfil** | Usuarios con rol, activación/desactivación y restablecimiento de contraseña. Cada persona edita sus datos y cambia su contraseña. |

### Reglas de negocio

- Al **crear un pedido** se descuentan automáticamente los insumos según la receta. Si no hay stock suficiente, el pedido se rechaza indicando qué insumo falta y cuánto.
- Dos cajas que venden al mismo tiempo nunca consumen el mismo stock: los descuentos son condicionales y atómicos en PostgreSQL.
- Al **cancelar un pedido** los insumos vuelven al inventario.
- Los precios y nombres se guardan en cada pedido, así que cambiar el menú no altera los pedidos anteriores.
- Los estados siguen un flujo fijo: no se puede saltar pasos ni reabrir un pedido entregado o cancelado.
- Cada vez que se ocupa una mesa se abre una **cuenta**. Todos los pedidos de esa visita se suman a la misma cuenta, aunque se hagan en momentos distintos. Los pedidos cancelados no suman.
- El primer pedido en una mesa libre o reservada la ocupa automáticamente. La mesa sólo se libera, cerrando la cuenta, cuando ya no tiene pedidos sin entregar.
- Si dos meseros cambian la misma mesa a la vez, sólo uno lo logra; el otro recibe un aviso para recargar.

### Roles

| Permiso | Administrador | Caja | Mesero | Cocina |
| --- | :-: | :-: | :-: | :-: |
| Ver inicio, pedidos y menú | ✅ | ✅ | ✅ | ✅ |
| Crear pedidos | ✅ | ✅ | ✅ | — |
| Preparar / marcar listo | ✅ | — | — | ✅ |
| Marcar entregado | ✅ | ✅ | ✅ | — |
| Cancelar pedidos | ✅ | ✅ | — | — |
| Ver mesas, ocupar, reservar y liberar | ✅ | ✅ | ✅ | — |
| Configurar mesas (número, puestos, zona) | ✅ | — | — | — |
| Ver inventario | ✅ | ✅ | — | ✅ |
| Registrar compras y mermas | ✅ | — | — | ✅ |
| Gestionar menú, insumos, costos y equipo | ✅ | — | — | — |

## Requisitos

- Node.js 20.19 o superior (probado con Node 24).
- PostgreSQL 14 o superior. Para desarrollo basta Docker Desktop: el proyecto trae `docker-compose.yml`.

## Puesta en marcha (desarrollo)

```bash
docker compose up -d        # PostgreSQL en localhost:5433 (bases katsu y katsu_test)
npm install                 # instala dependencias y genera el cliente de Prisma
cp .env.example .env        # y cambia SESSION_SECRET por una clave aleatoria
npm run db:migrate          # crea las tablas
npm run db:seed             # opcional: menú, insumos y usuarios de ejemplo
npm run dev                 # http://localhost:3000
```

Usuarios de ejemplo (sólo para desarrollo; contraseña `Katsu2026`):
`admin@katsu.co`, `caja@katsu.co`, `mesero@katsu.co`, `cocina@katsu.co`.

> Antes de usarla con datos reales, crea tu propio administrador y desactiva o cambia la contraseña de las cuentas de ejemplo.

### Usarla desde otros equipos de la red (celular, tablet de cocina)

Abre la dirección "Network" que muestra `npm run dev` (p. ej. `http://192.168.1.5:3000`). Las IP privadas (192.168.x.x, 10.x.x.x, 172.x.x.x) ya están permitidas; para otros nombres o túneles agrega `DEV_ALLOWED_ORIGINS` en `.env`. Si Windows lo pregunta, permite a Node.js en el firewall para redes privadas.

## Scripts

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Build y servidor de producción |
| `npm test` | Pruebas unitarias y de integración (Vitest, contra `TEST_DATABASE_URL`) |
| `npm run check` | Tipos + lint + pruebas |
| `npm run db:migrate` | Crea o aplica migraciones en desarrollo |
| `npm run db:deploy` | Aplica migraciones en producción |
| `npm run db:seed` | Carga datos de ejemplo |
| `npm run db:studio` | Explorador visual de la base de datos |

> Las pruebas **borran** la base `TEST_DATABASE_URL` en cada ejecución; por seguridad se niegan a correr si su nombre no termina en `_test`.

## Compartir con GitHub Codespaces

Para mostrar la app o probarla sin instalar nada, GitHub la puede levantar en la nube con su propia base de datos:

1. En GitHub, en la página del repositorio: **Code → Codespaces → Create codespace on main**.
2. Espera a que termine la instalación (unos 3-5 minutos la primera vez). En la terminal aparece la contraseña de los usuarios, generada al azar para ese codespace; también queda en `.devcontainer/credenciales.txt`.
3. Cuando la app termine de compilar, abre la pestaña **Ports**, busca el puerto **3000 (Katsu)** y abre la dirección `https://…-3000.app.github.dev`.
4. Para compartirla con otra persona: clic derecho sobre el puerto 3000 → **Port Visibility → Public**, y envíale la dirección y la contraseña.

Tenlo en cuenta:

- Es para demostraciones y pruebas, no para operar el restaurante. El codespace se apaga tras 30 minutos sin uso y, al apagarse, la dirección deja de funcionar hasta que lo vuelvas a encender desde GitHub (los datos se conservan).
- El plan gratuito de GitHub incluye unas 60 horas al mes de un codespace de 2 núcleos. Apágalo o bórralo cuando no lo uses en **github.com/codespaces**.
- Cada codespace tiene su propia base de datos, separada de la de tu equipo y de la de producción.

## Subir a la nube

1. **Base de datos PostgreSQL administrada** (Neon, Supabase, Railway, Render, AWS RDS, Google Cloud SQL…). Copia su cadena de conexión (normalmente termina en `?sslmode=require`).
2. **Migraciones**, desde tu equipo o en el pipeline de despliegue:
   ```bash
   DATABASE_URL="postgresql://…" npm run db:deploy
   ```
3. **La app**, con el `Dockerfile` incluido (Railway, Render, Fly.io, Google Cloud Run, AWS App Runner…) o en Vercel, definiendo las variables de entorno:
   - `DATABASE_URL`: la cadena de conexión.
   - `SESSION_SECRET`: una clave aleatoria de 32 caracteres o más.

   ```bash
   docker build -t katsu .
   docker run -p 3000:3000 -e DATABASE_URL=… -e SESSION_SECRET=… katsu
   ```

### Hostinger

Katsu necesita Node.js y PostgreSQL. Los planes de hosting compartido o "Cloud" de Hostinger sólo ofrecen MySQL, así que se necesita un **VPS** (los planes KVM), donde se instala Docker y se ejecuta la app con su base. Otra opción es usar el VPS sólo para la app y una base PostgreSQL administrada (Neon, Supabase…).

Si la app queda detrás de un proxy que reenvía las peticiones con su propio host (en lugar del dominio público), define `SERVER_ACTIONS_ALLOWED_ORIGINS` con el dominio antes de compilar; si no, los formularios se rechazan como petición de otro origen.

La cookie de sesión se marca `secure` automáticamente cuando la app se sirve por HTTPS, como ocurre en todos esos proveedores.

## App de escritorio

Katsu es una aplicación web instalable (PWA). Abre la app en **Chrome o Edge** y usa **Instalar Katsu** (el ícono ⊕ de la barra de direcciones, o el menú → *Aplicaciones* → *Instalar*). Queda con ventana propia, ícono en el menú de inicio y la barra de tareas, y accesos directos a *Nuevo pedido*, *Cocina* e *Inventario*. En Android e iOS funciona igual ("Agregar a pantalla de inicio").

Al estar en la nube, todos los equipos (caja, cocina, celulares) ven los mismos datos en tiempo real. Si más adelante se necesita un instalador `.exe` (por ejemplo, para imprimir tickets directamente), se puede envolver la misma app con Tauri o Electron sin reescribirla.

## Arquitectura

**Stack:** Next.js 16 (App Router, Server Components, Server Actions, Cache Components) · React 19 · TypeScript estricto · Tailwind CSS 4 · Prisma 7 + PostgreSQL · Zod · jose (JWT) · bcrypt · Vitest · Docker.

```
prisma/              esquema, migraciones y datos de ejemplo
docker/              script que crea la base de pruebas en el contenedor
src/
  domain/            reglas de negocio puras (sin dependencias de servidor): permisos,
                     flujo de pedidos, cálculo de insumos, inventario, unidades, etiquetas
  lib/               utilidades: validación (Zod), formato COP/fechas, BD, sesión
    auth/            sesión JWT en cookie httpOnly + Data Access Layer
  server/            servicios de datos (transacciones Prisma)
    actions/         Server Actions: autorización → validación → servicio
  components/        UI reutilizable (botones, formularios, navegación)
  app/
    login/           inicio de sesión
    (app)/           secciones autenticadas: inicio, pedidos, cocina, productos,
                     inventario, usuarios, perfil
  proxy.ts           redirección optimista al login si no hay sesión
test/                configuración de la base de datos de pruebas
```

Decisiones principales:

- **Seguridad en capas.** `proxy.ts` sólo hace una redirección rápida. La verificación real ocurre en el *Data Access Layer* (`src/lib/auth/dal.ts`): valida la firma de la sesión y consulta el usuario en cada petición, así que desactivar una cuenta o cambiar su rol tiene efecto inmediato. Cada Server Action vuelve a comprobar el permiso; nunca se confía en lo que oculta la interfaz.
- **El servidor es la fuente de verdad.** Los precios de un pedido se toman de la base de datos, no del navegador. Toda entrada se valida con Zod.
- **Consistencia del inventario.** Crear y cancelar pedidos ocurre en transacciones, con descuentos condicionales (`stock >= cantidad`) y bloqueo optimista en los cambios de estado y movimientos manuales, para evitar ventas dobles o stock negativo con varias cajas a la vez. El número de pedido es una secuencia de PostgreSQL.
- **Dinero como enteros** (pesos colombianos sin decimales). **Cantidades exactas** como `numeric(14,3)` en la unidad base de cada insumo (g, ml o und); kg, libras, litros, galones y presentaciones se convierten en el servidor (`src/domain/units.ts`), nunca con un factor enviado por el navegador. Los números se escriben como en Colombia: `1,5` y `1.500`.
- **Lógica de negocio pura** en `src/domain`, probada de forma aislada; los servicios se prueban contra una base PostgreSQL real.
- **Accesibilidad.** Etiquetas asociadas a cada campo, errores anunciados con `role="alert"`, foco visible, enlace para saltar al contenido, objetivos táctiles de 44 px y contrastes AA.

## Próximos pasos sugeridos

- Reportes por rango de fechas y exportación a Excel.
- Cierre de caja por turno.
- Menú público y pedidos en línea para clientes.
- Fotos de productos.
- Notificaciones en tiempo real para cocina (en lugar del refresco cada 15 s).
- Impresión de comandas y tickets.
