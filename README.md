# EVENTO.AI

Sube la captura del chat donde tus amigos planean la fiesta y recibe la página del evento, con la lista de quién ya dijo que va.

Proyecto de Ian y Ricardo para el Deskathon 2026. En construcción. El plan completo está en [PLAN.md](PLAN.md).

## Cómo correrlo

Necesitas Node.js 22 o más nuevo.

```bash
npm install
cp .env.example .env.local   # y llena las llaves
npm run dev
```

Abre http://localhost:3000.

## Carpetas

| Carpeta | Qué contiene | Responsable |
|---|---|---|
| `app/api`, `lib` | API y agentes | Ricardo |
| `deska-panel` | Panel para Deska | Ricardo |
| `app` (páginas), `components` | Pantallas | Ian |
