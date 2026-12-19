# SPEC.md — Correspondencia Santa

## Objetivo

Aplicación web navideña donde los usuarios pueden escribir una carta dirigida a Santa Claus, enviarla y recibir de inmediato una respuesta personalizada en formato de postal navideña, además de poder consultar las cartas enviadas recientemente.

## Stack técnico

- **Framework:** Next.js 15 (`^15.1.0`) con App Router
- **Librería UI:** React 19 (`^19.0.0`)
- **Lenguaje:** TypeScript (`^5.7.0`)
- **Estilos:** Tailwind CSS v4 (`^4.0.0` con `@tailwindcss/postcss`)
- **Contenedorización / Despliegue:** Docker (`Dockerfile`) y Google Cloud Run

## Funcionalidades

- **Formulario:** Permite al usuario redactar y enviar su carta a Santa (por ejemplo, ingresando su nombre y el contenido de la carta) mediante una petición al endpoint `/api/carta`.
- **Postal:** Muestra la respuesta de Santa en un formato visual de postal navideña inmediatamente después de enviar la carta.
- **Cartas recientes:** Lista las cartas enviadas recientemente junto con sus respuestas para que puedan consultarse en la misma sesión.

## Estructura de archivos

```text
correspondencia-santa/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── carta/
│   │   │       └── route.ts   # Endpoint API para recibir cartas y devolver la respuesta de Santa
│   │   ├── globals.css        # Estilos globales y configuración de Tailwind CSS
│   │   ├── layout.tsx         # Layout raíz de la aplicación
│   │   └── page.tsx           # Página principal (formulario, postal y cartas recientes)
│   └── lib/
│       └── santa.ts           # Lógica de generación de respuestas y almacenamiento en memoria
├── .dockerignore
├── .gcloudignore
├── .gitignore
├── Dockerfile                 # Imagen de contenedor para producción / Cloud Run
├── next.config.ts             # Configuración de Next.js
├── package.json               # Dependencias y scripts del proyecto
├── postcss.config.mjs         # Configuración de PostCSS para Tailwind v4
└── tsconfig.json              # Configuración de TypeScript
```

## Cómo correr en local

1. Instalar las dependencias:
   ```bash
   npm install
   ```
2. Iniciar el servidor de desarrollo:
   ```bash
   npm run dev
   ```
3. Abrir [http://localhost:3000](http://localhost:3000) en el navegador.

Otros scripts disponibles en `package.json`:
- `npm run build` — Compila la aplicación para producción.
- `npm run start` — Inicia el servidor de producción.
- `npm run lint` — Ejecuta el linter de Next.js.

## Cómo desplegar en Cloud Run

El proyecto incluye `Dockerfile` y `.gcloudignore` listos para desplegar en Google Cloud Run:

1. Asegúrate de tener instalado y autenticado Google Cloud CLI (`gcloud`) con un proyecto activo.
2. Despliega directamente desde el código fuente ejecutando:
   ```bash
   gcloud run deploy correspondencia-santa --source . --region us-central1 --allow-unauthenticated
   ```
   *(Ajusta el nombre del servicio y la `--region` según tus preferencias).*

## Decisiones tomadas

- **Respuestas prediseñadas por ahora:** Las respuestas de Santa se generan mediante lógica/plantillas prediseñadas en `src/lib/santa.ts` sin depender todavía de un servicio externo de IA.
- **Cartas guardadas en memoria:** El historial de cartas recientes se almacena en memoria en el servidor, por lo que se reinicia cada vez que el servidor o contenedor se detiene o escala a cero.
- **Next.js App Router + API Route:** Se centralizó tanto la interfaz como el endpoint `/api/carta` en un único proyecto Next.js para simplificar el desarrollo y el despliegue en un solo contenedor.

## Pendientes

- **Conectar un modelo de IA para que Santa responda:** Integrar un modelo de lenguaje (LLM) en el backend para generar respuestas dinámicas y personalizadas según el contenido de cada carta.
- **Guardar las cartas de forma permanente:** Reemplazar el almacenamiento en memoria por una base de datos persistente (por ejemplo, Firestore, PostgreSQL o similar) para conservar las cartas entre reinicios.
