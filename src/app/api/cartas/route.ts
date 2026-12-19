import { NextResponse } from "next/server";
import type { Timestamp } from "@google-cloud/firestore";
import { firestore } from "@/lib/firestore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await firestore
      .collection("cartas")
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    const cartas = snapshot.docs.map((doc) => {
      const data = doc.data();
      const createdAtRaw = data.createdAt as Timestamp | Date | string | undefined;

      let createdAt = "";
      if (
        createdAtRaw &&
        typeof createdAtRaw === "object" &&
        "toDate" in createdAtRaw &&
        typeof createdAtRaw.toDate === "function"
      ) {
        createdAt = createdAtRaw.toDate().toISOString();
      } else if (createdAtRaw instanceof Date) {
        createdAt = createdAtRaw.toISOString();
      } else if (typeof createdAtRaw === "string") {
        createdAt = createdAtRaw;
      }

      return {
        id: doc.id,
        nombre: typeof data.nombre === "string" ? data.nombre : "",
        ciudad: typeof data.ciudad === "string" ? data.ciudad : "",
        respuesta: typeof data.respuesta === "string" ? data.respuesta : "",
        createdAt,
      };
    });

    return NextResponse.json({ cartas });
  } catch (error) {
    console.error("Error al consultar cartas recientes en Firestore:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las cartas recientes.", cartas: [] },
      { status: 500 }
    );
  }
}
