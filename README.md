# 🎅 La Correspondencia de Santa

Aplicación web full-stack desarrollada durante el reto **"12 días construyendo con Gemini"** (Código Facilito + Google). Permite enviar cartas al Polo Norte, recibir respuestas personalizadas generadas por inteligencia artificial (actuando como un Santa Claus inspirado en la sabiduría taoísta) en formato de postal navideña y consultar el historial reciente de cartas.

## 🌐 URL en producción
* `https://correspondencia-santa-275573351677.us-central1.run.app/`

> *Nota: El despliegue en Cloud Run se ejecutó con créditos temporales de Google Cloud, por lo que el enlace puede estar inactivo después del periodo de evaluación. El código fuente completo y las instrucciones para correrlo localmente se encuentran en este repositorio.*

---

## 🗄️ Servicio de datos
* **Base de datos:** Cloud Firestore (modo Native, *serverless*) en Google Cloud.
* **Colección:** `cartas`
* **Propósito:** Almacenar de forma persistente cada carta enviada y la respuesta generada por Santa, evitando que el historial se pierda si el servicio escala a cero o se reinicia.

---

## 🧠 System Prompt (`SANTA_SYSTEM_PROMPT`)
Instrucción configurada en el backend para definir la personalidad y filosofía de respuesta de Santa Claus:

```typescript
const response = await ai.models.generateContent({
  model: MODELO_GEMINI,
  contents: `Eres Santa Claus respondiendo desde el Polo Norte. Observa con serenidad y aceptación el mensaje. Redacta una respuesta inspirada en la sabiduría taoísta en formato de postal navideña para ${nombre}, que escribe desde ${ciudad}. Su carta dice: "${carta}".Enfócate en el flujo natural de la vida, en la aceptación, en el desapego, y en cómo los problemas se resuelven cuando dejamos de luchar y nos dejamos llevar por el fluir natural de las cosas, siguiendo la filosofía taoísta.`,
});
```

---

## 🛠️ Stack Tecnológico
* **Frontend & Backend:** Next.js (App Router), TypeScript y Tailwind CSS.
* **Inteligencia Artificial:** Google Gen AI SDK (`@google/genai`) conectado a **Gemini Enterprise Agent Platform (Vertex AI)** usando autenticación segura sin API Keys (`vertexai: true` + ADC / Cuenta de Servicio)[cite: 5].
* **Base de datos:** Google Cloud Firestore (modo Native).
* **Despliegue y Contenedores:** Google Cloud Run con `Dockerfile`.
* **Entorno de desarrollo:** Google Antigravity IDE y MCP (Model Context Protocol).

---

## ✨ Funcionalidades Principales
* **Formulario responsivo:** Campos para nombre, ciudad y carta, con chips de sugerencias rápidas.
* **Buzón postal navideño:** Vista en dos pestañas para leer la **"Postal de Santa"** y explorar las **"Cartas recientes"** guardadas en Firestore.
* **Respuestas dinámicas con IA:** Generación en tiempo real mediante Gemini con un enfoque sereno y taoísta, con respaldo en plantillas locales en caso de error.

---

## 🚀 Cómo ejecutar en local
1. Clona el repositorio e instala las dependencias:
   ```bash
   npm install

1. Autentícate con Google Cloud (Application Default Credentials) para usar Gemini y Firestore sin API keys estáticas:
   ```bash
   gcloud auth application-default login

2. Crea un archivo .env.local (excluido en .gitignore) con tu Project ID y modelo.
3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
Abre `http://localhost:3000` en tu navegador.

☁️ Despliegue en Google Cloud Run
   ```bash
gcloud run deploy correspondencia-santa --source . --region us-central1 --allow-unauthenticated
   ```

---

**Autor:** Erik Rivera (`Kire-RM`)

