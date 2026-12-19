import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { firestore } from "@/lib/firestore";
import { generarRespuesta, type CartaGuardada } from "@/lib/santa";

const MODELO_GEMINI = "gemini-3.8-flash";

const ai = new GoogleGenAI({
  vertexai: true,
  project: "gdp-event-bkc6y3",
  location: "global",
});

const MAX_CARACTERES_CARTA = 500;
const MAX_CARTAS_EN_MEMORIA = 50;

// Lista en memoria del servidor para almacenar las cartas recientes.
const cartasRecientes: CartaGuardada[] = [];

export async function GET() {
  return NextResponse.json({
    cartas: cartasRecientes,
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<{
      nombre: unknown;
      ciudad: unknown;
      carta: unknown;
    }>;
    console.log(body);
    const nombre = typeof body.nombre === "string" ? body.nombre.trim() : "";
    const ciudad = typeof body.ciudad === "string" ? body.ciudad.trim() : "";
    const carta = typeof body.carta === "string" ? body.carta.trim() : "";

    if (!nombre || !ciudad || !carta) {
      return NextResponse.json(
        { error: "Por favor completa tu nombre, tu ciudad y tu carta para Santa." },
        { status: 400 }
      );
    }

    if (carta.length > MAX_CARACTERES_CARTA) {
      return NextResponse.json(
        {
          error: `La carta no puede superar los ${MAX_CARACTERES_CARTA} caracteres.`,
        },
        { status: 400 }
      );
    }

    const response = await ai.models.generateContent({
      model: MODELO_GEMINI,
      contents: `Eres Santa Claus respondiendo desde el Polo Norte. Observa con serenidad y aceptación el mensaje. Redacta una respuesta inspirada en la sabiduría taoísta para ${nombre}, que escribe desde ${ciudad}. Su carta dice: "${carta}". Enfócate en el flujo natural de la vida, en la aceptación, en el desapego, y en cómo los problemas se resuelven cuando dejamos de luchar y nos dejamos llevar por el fluir natural de las cosas, siguiendo la filosofía taoísta. Devuelve únicamente el texto de la carta de respuesta (saludo, cuerpo y despedida firmada por Santa Claus), sin describir ninguna imagen ni ilustración frontal de la postal.`,
    });

    const respuesta =
      response.text?.trim() || generarRespuesta({ nombre, ciudad, carta });

    let idGenerado = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
      const docRef = await firestore.collection("cartas").add({
        nombre,
        ciudad,
        carta,
        respuesta,
        createdAt: new Date(),
      } as any);
      idGenerado = docRef.id;
    } catch (firestoreError) {
      console.error("Error al guardar la carta en Firestore:", firestoreError);
    }

    const nuevaCarta: CartaGuardada = {
      id: idGenerado,
      nombre,
      ciudad,
      carta,
      respuesta,
      fecha: new Date().toISOString(),
    };

    cartasRecientes.unshift(nuevaCarta);
    if (cartasRecientes.length > MAX_CARTAS_EN_MEMORIA) {
      cartasRecientes.pop();
    }

    return NextResponse.json(
      {
        respuesta,
        carta: nuevaCarta,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ERROR:", error);
    return NextResponse.json(
      {
        error: "No pudimos procesar tu carta. Intenta nuevamente.",
      },
      { status: 400 }
    );
  }
}
