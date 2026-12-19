"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import type { CartaGuardada } from "@/lib/santa";

const MAX_CARACTERES = 500;

interface CartaReciente {
  id: string;
  nombre: string;
  ciudad: string;
  respuesta: string;
  createdAt: string;
}

interface SegmentoTexto {
  text: string;
  bold?: boolean;
  italic?: boolean;
  isBreak?: boolean;
}

interface ParrafoParseado {
  segmentos: SegmentoTexto[];
  longitudTotal: number;
}

const SUGERENCIAS_RAPIDAS = [
  {
    etiqueta: "Salud y alegría para mi familia",
    texto:
      "Querido Santa, este año solo quiero pedir salud, paz y mucha alegría para toda mi familia.",
  },
  {
    etiqueta: "Aprender a dominar mis emociones",
    texto:
      "Querido Santa, me gustaría aprender a mantener la calma y dominar mis emociones en los momentos difíciles.",
  },
];

const MENSAJES_CARGA = [
  "Los elfos están leyendo tu carta...",
  "Santa está preparando su pluma...",
  "Sellando tu postal en el Polo Norte...",
];

// Datos deterministas para evitar errores de hidratación entre SSR y cliente
const COPOS_NIEVE = [
  { left: "4%", size: 4, opacity: 0.55, duracion: "15s", retraso: "-2s", deriva: "16px" },
  { left: "9%", size: 6, opacity: 0.45, duracion: "19s", retraso: "-8s", deriva: "22px" },
  { left: "14%", size: 3, opacity: 0.6, duracion: "13s", retraso: "-4s", deriva: "14px" },
  { left: "19%", size: 5, opacity: 0.35, duracion: "21s", retraso: "-11s", deriva: "24px" },
  { left: "24%", size: 3, opacity: 0.5, duracion: "14s", retraso: "-6s", deriva: "18px" },
  { left: "29%", size: 7, opacity: 0.3, duracion: "23s", retraso: "-1s", deriva: "26px" },
  { left: "34%", size: 4, opacity: 0.55, duracion: "16s", retraso: "-10s", deriva: "16px" },
  { left: "39%", size: 5, opacity: 0.4, duracion: "18s", retraso: "-5s", deriva: "20px" },
  { left: "44%", size: 3, opacity: 0.65, duracion: "12s", retraso: "-9s", deriva: "12px" },
  { left: "49%", size: 6, opacity: 0.35, duracion: "20s", retraso: "-3s", deriva: "22px" },
  { left: "54%", size: 4, opacity: 0.5, duracion: "15s", retraso: "-12s", deriva: "18px" },
  { left: "59%", size: 3, opacity: 0.45, duracion: "17s", retraso: "-7s", deriva: "14px" },
  { left: "64%", size: 7, opacity: 0.28, duracion: "24s", retraso: "-2s", deriva: "28px" },
  { left: "69%", size: 4, opacity: 0.55, duracion: "14s", retraso: "-10s", deriva: "16px" },
  { left: "74%", size: 5, opacity: 0.42, duracion: "19s", retraso: "-6s", deriva: "20px" },
  { left: "79%", size: 3, opacity: 0.6, duracion: "13s", retraso: "-1s", deriva: "15px" },
  { left: "84%", size: 6, opacity: 0.34, duracion: "22s", retraso: "-13s", deriva: "24px" },
  { left: "89%", size: 4, opacity: 0.5, duracion: "16s", retraso: "-4s", deriva: "18px" },
  { left: "94%", size: 5, opacity: 0.4, duracion: "18s", retraso: "-9s", deriva: "20px" },
  { left: "12%", size: 2.5, opacity: 0.5, duracion: "11s", retraso: "-3s", deriva: "10px" },
  { left: "27%", size: 3, opacity: 0.45, duracion: "15s", retraso: "-14s", deriva: "14px" },
  { left: "42%", size: 2.5, opacity: 0.55, duracion: "12s", retraso: "-6s", deriva: "12px" },
  { left: "57%", size: 3.5, opacity: 0.4, duracion: "16s", retraso: "-2s", deriva: "16px" },
  { left: "72%", size: 2.5, opacity: 0.52, duracion: "13s", retraso: "-8s", deriva: "12px" },
  { left: "87%", size: 3, opacity: 0.48, duracion: "14s", retraso: "-5s", deriva: "14px" },
  { left: "97%", size: 3.5, opacity: 0.38, duracion: "17s", retraso: "-11s", deriva: "16px" },
];

function parsearLineaMarkdown(linea: string): SegmentoTexto[] {
  const segmentos: SegmentoTexto[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let ultimoIndice = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(linea)) !== null) {
    if (match.index > ultimoIndice) {
      segmentos.push({ text: linea.slice(ultimoIndice, match.index) });
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      segmentos.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith("*") && token.endsWith("*")) {
      segmentos.push({ text: token.slice(1, -1), italic: true });
    }
    ultimoIndice = regex.lastIndex;
  }

  if (ultimoIndice < linea.length) {
    segmentos.push({ text: linea.slice(ultimoIndice) });
  }

  return segmentos;
}

function parsearMarkdownAParrafos(texto: string): {
  parrafos: ParrafoParseado[];
  textoPlano: string;
} {
  const bloques = texto
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const parrafos: ParrafoParseado[] = [];
  const planoPartes: string[] = [];

  for (const bloque of bloques) {
    const lineas = bloque.split("\n");
    const segmentos: SegmentoTexto[] = [];
    let longitudTotal = 0;

    lineas.forEach((linea, lIdx) => {
      const segsLinea = parsearLineaMarkdown(linea);
      for (const s of segsLinea) {
        segmentos.push(s);
        longitudTotal += s.text.length;
        planoPartes.push(s.text);
      }
      if (lIdx < lineas.length - 1) {
        segmentos.push({ text: "\n", isBreak: true });
        longitudTotal += 1;
        planoPartes.push("\n");
      }
    });

    parrafos.push({ segmentos, longitudTotal });
  }

  return { parrafos, textoPlano: planoPartes.join("") };
}

function formatearFechaEsMX(iso: string): string {
  try {
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return iso;
    return new Intl.DateTimeFormat("es-MX", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(fecha);
  } catch {
    return iso;
  }
}

/* ---------- 6 Escenas SVG nocturnas minimalistas ---------- */

function EscenaTrineoLuna() {
  return (
    <svg
      viewBox="0 0 600 190"
      className="h-44 w-full rounded-lg object-cover shadow-inner ring-1 ring-stone-300/70"
      role="img"
      aria-label="Silueta del trineo con renos frente a la luna"
    >
      <defs>
        <linearGradient id="cielo-trineo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b172c" />
          <stop offset="65%" stopColor="#1b355c" />
          <stop offset="100%" stopColor="#466c96" />
        </linearGradient>
        <radialGradient id="luna-resplandor" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fef9e3" stopOpacity="1" />
          <stop offset="65%" stopColor="#f5e6b3" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#f5e6b3" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="190" fill="url(#cielo-trineo)" />
      <circle cx="310" cy="78" r="64" fill="url(#luna-resplandor)" />
      <circle cx="310" cy="78" r="40" fill="#fcf4d9" />

      <g fill="#fff" opacity="0.8">
        <circle cx="70" cy="28" r="1.4" />
        <circle cx="145" cy="46" r="1.1" />
        <circle cx="205" cy="22" r="1.5" />
        <circle cx="420" cy="30" r="1.3" />
        <circle cx="485" cy="52" r="1.6" />
        <circle cx="540" cy="24" r="1.2" />
      </g>

      {/* Silueta de trineo y renos cruzando la luna */}
      <g fill="#0e1e36" transform="translate(232, 62) scale(0.92)">
        {/* Trineo */}
        <path d="M8 28 C14 28 18 22 22 18 L48 18 L50 28 Z" />
        <path d="M2 31 Q26 36 56 30" stroke="#0e1e36" strokeWidth="2.4" fill="none" />
        <circle cx="34" cy="14" r="4" />
        {/* Riendas */}
        <path d="M48 22 L118 17" stroke="#0e1e36" strokeWidth="1" fill="none" />
        {/* Reno 1 */}
        <ellipse cx="82" cy="21" rx="8" ry="4" />
        <rect x="88" y="13" width="3" height="8" transform="rotate(-15 88 13)" />
        <circle cx="92" cy="12" r="2.6" />
        <path d="M77 24 L73 30 M86 24 L90 30" stroke="#0e1e36" strokeWidth="1.6" />
        {/* Reno 2 */}
        <ellipse cx="114" cy="18" rx="8" ry="4" />
        <rect x="120" y="10" width="3" height="8" transform="rotate(-15 120 10)" />
        <circle cx="124" cy="9" r="2.6" />
        <circle cx="127" cy="9" r="1.3" fill="#ef4444" />
        <path d="M109 21 L105 27 M118 21 L122 27" stroke="#0e1e36" strokeWidth="1.6" />
      </g>

      <path d="M0 144 Q160 124 320 142 T600 134 L600 190 L0 190 Z" fill="#183252" />
      <path d="M0 156 Q200 142 410 156 T600 148 L600 190 L0 190 Z" fill="#dce7f3" />
      <g fill="#0e223b">
        <polygon points="48,162 66,112 84,162" />
        <polygon points="82,166 96,126 110,166" />
        <polygon points="492,162 512,106 532,162" />
        <polygon points="530,164 548,120 566,164" />
      </g>
    </svg>
  );
}

function EscenaArbolIluminado() {
  return (
    <svg
      viewBox="0 0 600 190"
      className="h-44 w-full rounded-lg object-cover shadow-inner ring-1 ring-stone-300/70"
      role="img"
      aria-label="Árbol de Navidad iluminado bajo un cielo nocturno"
    >
      <defs>
        <linearGradient id="cielo-arbol" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0c1a30" />
          <stop offset="70%" stopColor="#1f3b61" />
          <stop offset="100%" stopColor="#587ca1" />
        </linearGradient>
        <radialGradient id="halo-estrella" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="600" height="190" fill="url(#cielo-arbol)" />
      <circle cx="300" cy="40" r="34" fill="url(#halo-estrella)" />

      <g fill="#fef3c7" opacity="0.8">
        <circle cx="80" cy="36" r="1.4" />
        <circle cx="170" cy="24" r="1.2" />
        <circle cx="240" cy="52" r="1.1" />
        <circle cx="370" cy="32" r="1.5" />
        <circle cx="450" cy="22" r="1.3" />
        <circle cx="520" cy="44" r="1.4" />
      </g>

      <path d="M0 144 Q180 130 360 146 T600 138 L600 190 L0 190 Z" fill="#dce7f3" />
      <path d="M0 158 Q220 148 440 160 T600 154 L600 190 L0 190 Z" fill="#f3f7fc" />

      {/* Pinos lejanos */}
      <g fill="#1c364f" opacity="0.7">
        <polygon points="90,148 112,96 134,148" />
        <polygon points="468,148 492,92 516,148" />
      </g>

      {/* Árbol central */}
      <rect x="291" y="142" width="18" height="22" rx="2" fill="#5c3a21" />
      <polygon points="300,44 256,96 344,96" fill="#1b4d3e" />
      <polygon points="300,66 244,124 356,124" fill="#174437" />
      <polygon points="300,92 232,148 368,148" fill="#143a2f" />

      {/* Estrella */}
      <polygon
        points="300,28 304,37 314,38 306,44 308,54 300,48 292,54 294,44 286,38 296,37"
        fill="#fcd34d"
      />

      {/* Luces cálidas */}
      <g fill="#fde68a">
        <circle cx="288" cy="76" r="2.6" />
        <circle cx="314" cy="82" r="2.4" />
        <circle cx="272" cy="108" r="2.8" />
        <circle cx="300" cy="102" r="2.6" />
        <circle cx="328" cy="112" r="2.6" />
        <circle cx="258" cy="134" r="3" />
        <circle cx="286" cy="130" r="2.6" />
        <circle cx="316" cy="136" r="2.8" />
        <circle cx="342" cy="132" r="2.6" />
      </g>
      <g fill="#ef4444">
        <circle cx="302" cy="72" r="2.4" />
        <circle cx="284" cy="116" r="2.5" />
        <circle cx="316" cy="122" r="2.5" />
        <circle cx="272" cy="142" r="2.6" />
      </g>

      {/* Pequeños regalos */}
      <rect x="252" y="152" width="22" height="14" rx="2" fill="#b91c1c" />
      <rect x="261" y="152" width="4" height="14" fill="#fcd34d" />
      <rect x="326" y="150" width="24" height="16" rx="2" fill="#1e40af" />
      <rect x="336" y="150" width="4" height="16" fill="#fef08a" />
    </svg>
  );
}

function EscenaCabanaEstrellada() {
  return (
    <svg
      viewBox="0 0 600 190"
      className="h-44 w-full rounded-lg object-cover shadow-inner ring-1 ring-stone-300/70"
      role="img"
      aria-label="Cabaña nevada con humo bajo una noche estrellada"
    >
      <defs>
        <linearGradient id="cielo-noche" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0f2038" />
          <stop offset="65%" stopColor="#214068" />
          <stop offset="100%" stopColor="#6387ad" />
        </linearGradient>
      </defs>
      <rect width="600" height="190" fill="url(#cielo-noche)" />
      <g fill="#fde68a">
        <circle cx="85" cy="34" r="1.5" />
        <circle cx="255" cy="42" r="1.3" />
        <circle cx="445" cy="38" r="1.4" />
      </g>
      <g fill="#fff" opacity="0.85">
        <circle cx="165" cy="24" r="1.8" />
        <circle cx="355" cy="26" r="1.7" />
        <circle cx="525" cy="28" r="1.8" />
      </g>

      <path d="M0 132 Q160 112 310 128 T600 126 L600 190 L0 190 Z" fill="#dce7f3" />
      <path d="M0 146 Q210 132 420 148 T600 144 L600 190 L0 190 Z" fill="#f3f7fc" />

      <g fill="#1d3b37">
        <polygon points="75,142 100,72 125,142" />
        <polygon points="120,146 142,88 164,146" />
        <polygon points="430,142 455,70 480,142" />
        <polygon points="478,146 504,80 530,146" />
      </g>

      <rect x="255" y="108" width="90" height="44" rx="3" fill="#6d4730" />
      <polygon points="244,110 300,74 356,110" fill="#4b2f1f" />
      <polygon points="244,110 300,74 356,110 348,113 300,81 252,113" fill="#f8fafc" />
      <rect x="322" y="76" width="12" height="22" fill="#5c3926" />
      <circle cx="328" cy="64" r="5" fill="#e2e8f0" opacity="0.55" />
      <circle cx="335" cy="52" r="7" fill="#e2e8f0" opacity="0.4" />
      <circle cx="344" cy="40" r="8" fill="#e2e8f0" opacity="0.25" />

      <rect x="272" y="122" width="18" height="16" rx="2" fill="#fbbf24" />
      <rect x="310" y="122" width="18" height="16" rx="2" fill="#fbbf24" />
      <rect x="292" y="126" width="16" height="26" rx="2" fill="#422818" />
    </svg>
  );
}

function EscenaBuzonPoloNorte() {
  return (
    <svg
      viewBox="0 0 600 190"
      className="h-44 w-full rounded-lg object-cover shadow-inner ring-1 ring-stone-300/70"
      role="img"
      aria-label="Buzón rojo del Polo Norte entre pinos nevados"
    >
      <defs>
        <linearGradient id="cielo-buzon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0d1b33" />
          <stop offset="65%" stopColor="#204068" />
          <stop offset="100%" stopColor="#779ab8" />
        </linearGradient>
      </defs>
      <rect width="600" height="190" fill="url(#cielo-buzon)" />
      <circle cx="110" cy="46" r="18" fill="#fef6d8" opacity="0.88" />
      <g fill="#fff" opacity="0.75">
        <circle cx="210" cy="30" r="1.4" />
        <circle cx="330" cy="22" r="1.2" />
        <circle cx="430" cy="34" r="1.5" />
        <circle cx="515" cy="26" r="1.3" />
      </g>

      <path d="M0 138 Q190 120 380 140 T600 130 L600 190 L0 190 Z" fill="#d5e3f0" />
      <path d="M0 154 Q230 140 460 156 T600 148 L600 190 L0 190 Z" fill="#f3f7fc" />

      <g fill="#1c3844">
        <polygon points="150,148 176,84 202,148" />
        <polygon points="410,148 438,78 466,148" />
        <polygon points="455,152 478,96 501,152" />
      </g>

      {/* Buzón del Polo Norte */}
      <rect x="294" y="114" width="12" height="54" rx="2" fill="#4b3621" />
      <path d="M266 116 L266 84 A34 24 0 0 1 334 84 L334 116 Z" fill="#b91c1c" />
      <path d="M264 85 A36 25 0 0 1 336 85 Q300 72 264 85 Z" fill="#f8fafc" />
      <rect x="278" y="96" width="44" height="5" rx="2" fill="#7f1d1d" />
      {/* Carta asomando */}
      <rect x="284" y="88" width="24" height="12" rx="1" fill="#fcf7ec" transform="rotate(-6 296 94)" />
      {/* Banderita dorada */}
      <rect x="334" y="76" width="3" height="28" fill="#fcd34d" />
      <polygon points="337,76 352,81 337,86" fill="#fcd34d" />
      {/* Farol suave */}
      <circle cx="300" cy="128" r="14" fill="#fde68a" opacity="0.16" />
    </svg>
  );
}

function EscenaCostalRegalos() {
  return (
    <svg
      viewBox="0 0 600 190"
      className="h-44 w-full rounded-lg object-cover shadow-inner ring-1 ring-stone-300/70"
      role="img"
      aria-label="Costal de Santa lleno de regalos sobre la nieve"
    >
      <defs>
        <linearGradient id="cielo-costal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#101f38" />
          <stop offset="65%" stopColor="#26456d" />
          <stop offset="100%" stopColor="#6c8fb0" />
        </linearGradient>
      </defs>
      <rect width="600" height="190" fill="url(#cielo-costal)" />
      <g fill="#fde68a" opacity="0.8">
        <circle cx="95" cy="30" r="1.5" />
        <circle cx="220" cy="40" r="1.3" />
        <circle cx="380" cy="24" r="1.6" />
        <circle cx="505" cy="38" r="1.4" />
      </g>

      <path d="M0 142 Q170 124 340 144 T600 132 L600 190 L0 190 Z" fill="#dce7f2" />
      <path d="M0 156 Q240 142 480 158 T600 150 L600 190 L0 190 Z" fill="#f4f8fc" />

      {/* Costal de Santa */}
      <path
        d="M250 156 C236 144 238 106 266 94 L274 78 C286 72 308 72 320 78 L328 94 C354 106 356 144 342 156 Z"
        fill="#991b1b"
      />
      <rect x="272" y="88" width="50" height="8" rx="4" fill="#fcd34d" />

      {/* Regalos alrededor y asomando */}
      <rect x="268" y="64" width="24" height="20" rx="2" fill="#166534" />
      <rect x="278" y="64" width="4" height="20" fill="#fde68a" />
      <rect x="296" y="60" width="22" height="24" rx="2" fill="#1d4ed8" />
      <rect x="305" y="60" width="4" height="24" fill="#f8fafc" />

      <rect x="210" y="132" width="38" height="28" rx="3" fill="#15803d" />
      <rect x="227" y="132" width="5" height="28" fill="#fcd34d" />
      <rect x="210" y="144" width="38" height="5" fill="#fcd34d" />

      <rect x="346" y="128" width="42" height="32" rx="3" fill="#1e3a8a" />
      <rect x="364" y="128" width="5" height="32" fill="#fef08a" />
      <rect x="346" y="142" width="42" height="5" fill="#fef08a" />

      <circle cx="300" cy="120" r="56" fill="#fde68a" opacity="0.08" />
    </svg>
  );
}

function EscenaAuroraMontanas() {
  return (
    <svg
      viewBox="0 0 600 190"
      className="h-44 w-full rounded-lg object-cover shadow-inner ring-1 ring-stone-300/70"
      role="img"
      aria-label="Paisaje invernal con auroras boreales y montañas nevadas"
    >
      <defs>
        <linearGradient id="cielo-aurora" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0e1e38" />
          <stop offset="65%" stopColor="#1b3b5a" />
          <stop offset="100%" stopColor="#467294" />
        </linearGradient>
        <linearGradient id="aurora-banda" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.1" />
          <stop offset="35%" stopColor="#6ee7b7" stopOpacity="0.58" />
          <stop offset="70%" stopColor="#a7f3d0" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      <rect width="600" height="190" fill="url(#cielo-aurora)" />
      <path
        d="M0 78 Q120 30 250 66 T490 46 T600 68 L600 94 Q470 72 340 92 T120 82 L0 98 Z"
        fill="url(#aurora-banda)"
      />
      <g fill="#fff" opacity="0.82">
        <circle cx="95" cy="24" r="1.4" />
        <circle cx="215" cy="28" r="1.3" />
        <circle cx="385" cy="22" r="1.5" />
        <circle cx="515" cy="30" r="1.3" />
      </g>

      <polygon points="0,152 115,72 230,152" fill="#4f6d8a" />
      <polygon points="150,152 295,56 440,152" fill="#3e5c78" />
      <polygon points="340,152 475,74 600,152" fill="#52718f" />

      <polygon points="115,72 86,93 115,87 142,93" fill="#eef5fc" />
      <polygon points="295,56 260,82 295,74 330,82" fill="#f8fbff" />
      <polygon points="475,74 446,94 475,88 504,94" fill="#eef5fc" />

      <path d="M0 144 Q180 132 360 146 T600 142 L600 190 L0 190 Z" fill="#e5eef7" />
    </svg>
  );
}

const ESCENAS_SVG = [
  EscenaTrineoLuna,
  EscenaArbolIluminado,
  EscenaCabanaEstrellada,
  EscenaBuzonPoloNorte,
  EscenaCostalRegalos,
  EscenaAuroraMontanas,
];

export default function Home() {
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [carta, setCarta] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [indiceCarga, setIndiceCarga] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [postalActual, setPostalActual] = useState<CartaGuardada | null>(null);
  const [escenaIndice, setEscenaIndice] = useState(0);
  const [pestana, setPestana] = useState<"postal" | "recientes">("postal");
  const [cartasRecientes, setCartasRecientes] = useState<CartaReciente[]>([]);
  const [cargandoRecientes, setCargandoRecientes] = useState(false);

  // Estados de UX solicitados
  const [silenciado, setSilenciado] = useState(false);
  const [cartaEnviadaSesion, setCartaEnviadaSesion] = useState(false);
  const [animarEscritura, setAnimarEscritura] = useState(false);
  const [caracteresVisibles, setCaracteresVisibles] = useState(0);
  const [isTypingComplete, setIsTypingComplete] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const silenciadoRef = useRef(silenciado);
  silenciadoRef.current = silenciado;

  function asegurarAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }

  function reproducirTeclaSutil() {
    if (silenciadoRef.current) return;
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== "running") return;
    try {
      const ahora = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 + Math.random() * 140, ahora);
      osc.frequency.exponentialRampToValueAtTime(220, ahora + 0.018);
      gain.gain.setValueAtTime(0.016, ahora);
      gain.gain.exponentialRampToValueAtTime(0.0001, ahora + 0.022);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ahora);
      osc.stop(ahora + 0.024);
    } catch {
      // Silenciamos cualquier error de audio del navegador
    }
  }

  function reproducirCampanita() {
    if (silenciadoRef.current) return;
    const ctx = audioCtxRef.current;
    if (!ctx || ctx.state !== "running") return;
    try {
      const ahora = ctx.currentTime;
      [1318.51, 2637.02].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ahora);
        gain.gain.setValueAtTime(i === 0 ? 0.045 : 0.02, ahora);
        gain.gain.exponentialRampToValueAtTime(0.0001, ahora + (i === 0 ? 1.05 : 0.75));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ahora);
        osc.stop(ahora + 1.1);
      });
    } catch {
      // Silenciamos cualquier error de audio del navegador
    }
  }

  async function cargarCartasRecientes() {
    setCargandoRecientes(true);
    try {
      const res = await fetch("/api/cartas", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { cartas?: CartaReciente[] };
      if (Array.isArray(data.cartas)) {
        setCartasRecientes(data.cartas);
      }
    } catch {
      // Ignoramos errores silenciosos al cargar el historial inicial
    } finally {
      setCargandoRecientes(false);
    }
  }

  useEffect(() => {
    void cargarCartasRecientes();
  }, []);

  // Rotación de mensajes de carga navideños
  useEffect(() => {
    if (!enviando) {
      setIndiceCarga(0);
      return;
    }
    const timer = window.setInterval(() => {
      setIndiceCarga((prev) => (prev + 1) % MENSAJES_CARGA.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [enviando]);

  const contenidoParseado = useMemo(() => {
    if (!postalActual) return { parrafos: [] as ParrafoParseado[], textoPlano: "" };
    return parsearMarkdownAParrafos(postalActual.respuesta);
  }, [postalActual]);

  // Efecto typewriter mágico únicamente para nuevas cartas generadas
  useEffect(() => {
    if (!postalActual) {
      setIsTypingComplete(false);
      setCaracteresVisibles(0);
      return;
    }

    const total = contenidoParseado.textoPlano.length;

    if (!animarEscritura || total === 0) {
      setCaracteresVisibles(total);
      setIsTypingComplete(true);
      return;
    }

    if (caracteresVisibles >= total) {
      setIsTypingComplete(true);
      reproducirCampanita();
      return;
    }

    const charActual = contenidoParseado.textoPlano[caracteresVisibles] ?? "";
    let delay = 20;
    if (charActual === "." || charActual === "!" || charActual === "?") {
      delay = 250;
    } else if (charActual === "," || charActual === ";" || charActual === ":") {
      delay = 150;
    } else if (charActual === "\n") {
      delay = 170;
    }

    const timeout = window.setTimeout(() => {
      if (charActual.trim().length > 0 && caracteresVisibles % 2 === 0) {
        reproducirTeclaSutil();
      }
      setCaracteresVisibles((prev) => prev + 1);
    }, delay);

    return () => window.clearTimeout(timeout);
  }, [postalActual, animarEscritura, caracteresVisibles, contenidoParseado.textoPlano]);

  async function manejarEnvio(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (cartaEnviadaSesion || enviando) return;
    setError(null);

    const nombreLimpio = nombre.trim();
    const ciudadLimpia = ciudad.trim();
    const cartaLimpia = carta.trim();

    if (!nombreLimpio || !ciudadLimpia || !cartaLimpia) {
      setError("Por favor completa tu nombre, tu ciudad y tu carta para Santa.");
      return;
    }

    if (cartaLimpia.length > MAX_CARACTERES) {
      setError(`Tu carta no puede superar los ${MAX_CARACTERES} caracteres.`);
      return;
    }

    // Desbloqueamos Web Audio en el gesto del usuario
    if (!silenciado) {
      asegurarAudioContext();
    }

    setEnviando(true);
    setPestana("postal");

    try {
      const res = await fetch("/api/carta", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nombre: nombreLimpio,
          ciudad: ciudadLimpia,
          carta: cartaLimpia,
        }),
      });

      const data = (await res.json()) as {
        carta?: CartaGuardada;
        error?: string;
      };

      if (!res.ok || !data.carta) {
        setError(data.error ?? "No se pudo enviar tu carta. Intenta de nuevo.");
        return;
      }

      setEscenaIndice(Math.floor(Math.random() * ESCENAS_SVG.length));
      setAnimarEscritura(true);
      setIsTypingComplete(false);
      setCaracteresVisibles(0);
      setPostalActual(data.carta);
      setCartaEnviadaSesion(true);
      setCartasRecientes((prev) =>
        [
          {
            id: data.carta!.id,
            nombre: data.carta!.nombre,
            ciudad: data.carta!.ciudad,
            respuesta: data.carta!.respuesta,
            createdAt: data.carta!.fecha,
          },
          ...prev,
        ].slice(0, 20)
      );
      setCarta("");
    } catch {
      setError("Ocurrió un problema de conexión con el Polo Norte.");
    } finally {
      setEnviando(false);
    }
  }

  function renderizarCuerpoPostal() {
    let restante = caracteresVisibles;
    const total = contenidoParseado.textoPlano.length;
    let cursorMostrado = false;

    return contenidoParseado.parrafos.map((parrafo, pIdx) => {
      if (restante <= 0 && animarEscritura && !isTypingComplete) {
        return null;
      }

      const hijos = parrafo.segmentos.map((seg, sIdx) => {
        if (restante <= 0 && animarEscritura && !isTypingComplete) {
          return null;
        }
        if (seg.isBreak) {
          restante -= 1;
          return <br key={`br-${pIdx}-${sIdx}`} />;
        }

        const textoSlice =
          animarEscritura && !isTypingComplete
            ? seg.text.slice(0, Math.max(0, restante))
            : seg.text;
        restante -= seg.text.length;

        if (!textoSlice) return null;

        if (seg.bold) {
          return (
            <strong key={`b-${pIdx}-${sIdx}`} className="font-semibold text-stone-900">
              {textoSlice}
            </strong>
          );
        }
        if (seg.italic) {
          return (
            <em key={`i-${pIdx}-${sIdx}`} className="italic text-stone-700">
              {textoSlice}
            </em>
          );
        }
        return <span key={`t-${pIdx}-${sIdx}`}>{textoSlice}</span>;
      });

      const esUltimoVisible =
        !isTypingComplete &&
        animarEscritura &&
        caracteresVisibles < total &&
        restante <= 0 &&
        !cursorMostrado;

      if (esUltimoVisible) {
        cursorMostrado = true;
      }

      return (
        <p key={`p-${pIdx}`} className="mb-3 last:mb-0">
          {hijos}
          {esUltimoVisible ? (
            <span className="cursor-dorado" aria-hidden="true" />
          ) : null}
        </p>
      );
    });
  }

  const EscenaActiva = ESCENAS_SVG[escenaIndice] ?? EscenaTrineoLuna;

  return (
    <div className="relative min-h-screen overflow-x-clip pb-16">
      {/* Atmósfera invernal fija: copos de nieve, ráfagas sutiles y pinos */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        {/* Destellos dorados */}
        <div className="absolute left-[8%] top-20 h-2 w-2 rounded-full bg-amber-200/70 shadow-[0_0_12px_4px_rgba(253,230,138,0.45)]" />
        <div className="absolute left-[22%] top-36 h-1.5 w-1.5 rounded-full bg-amber-100/60 shadow-[0_0_10px_3px_rgba(253,230,138,0.35)]" />
        <div className="absolute right-[14%] top-28 h-2 w-2 rounded-full bg-amber-200/75 shadow-[0_0_14px_4px_rgba(253,230,138,0.45)]" />
        <div className="absolute right-[28%] top-16 h-1.5 w-1.5 rounded-full bg-white/60" />

        {/* Ráfagas de viento curvas SVG */}
        <svg
          viewBox="0 0 1440 500"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-12 h-96 w-full opacity-25"
        >
          <path
            d="M-80 120 C240 60 520 180 860 110 C1100 60 1280 130 1520 90"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="1.2"
            strokeLinecap="round"
            className="rafaga-viento"
            style={{ "--duracion-viento": "13s", "--retraso-viento": "0s" } as CSSProperties}
          />
          <path
            d="M-80 260 C280 200 580 310 920 240 C1160 190 1320 260 1520 230"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="1"
            strokeLinecap="round"
            className="rafaga-viento"
            style={{ "--duracion-viento": "16s", "--retraso-viento": "-5s" } as CSSProperties}
          />
          <path
            d="M-80 380 C220 340 620 420 980 360 C1180 325 1340 375 1520 350"
            fill="none"
            stroke="#f0f9ff"
            strokeWidth="0.9"
            strokeLinecap="round"
            className="rafaga-viento"
            style={{ "--duracion-viento": "19s", "--retraso-viento": "-9s" } as CSSProperties}
          />
        </svg>

        {/* Copos de nieve cayendo suavemente */}
        {COPOS_NIEVE.map((copo, idx) => (
          <span
            key={idx}
            className="copo-nieve"
            style={
              {
                left: copo.left,
                width: `${copo.size}px`,
                height: `${copo.size}px`,
                opacity: copo.opacity,
                "--duracion": copo.duracion,
                "--retraso": copo.retraso,
                "--deriva": copo.deriva,
              } as CSSProperties
            }
          />
        ))}

        {/* Siluetas de pinos nevados en la base */}
        <svg
          viewBox="0 0 1440 200"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 h-44 w-full opacity-80"
        >
          <path
            d="M0 175 Q360 140 720 170 T1440 165 L1440 200 L0 200 Z"
            fill="#17345a"
          />
          <g fill="#0e2440">
            <polygon points="30,185 65,75 100,185" />
            <polygon points="85,190 115,105 145,190" />
            <polygon points="1300,185 1335,80 1370,185" />
            <polygon points="1355,190 1390,95 1425,190" />
          </g>
          <g fill="#b9d1ea" opacity="0.35">
            <polygon points="65,75 52,110 78,110" />
            <polygon points="1335,80 1322,115 1348,115" />
          </g>
        </svg>
      </div>

      {/* Encabezado */}
      <header className="no-print relative z-10 border-b border-white/10 bg-[#081325]/65 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium tracking-wider text-slate-300 uppercase">
              Servicio Postal del Polo Norte
            </span>
            <span className="hidden text-white/20 sm:inline">|</span>
            <h1 className="font-serif text-xl font-semibold tracking-wide text-[#f4d799] sm:text-2xl">
              La Correspondencia de Santa 🎅
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {cartasRecientes.length > 0 && (
              <span className="hidden rounded-full border border-white/10 bg-slate-900/50 px-3 py-1 text-xs text-slate-300 backdrop-blur-md sm:inline-flex">
                {cartasRecientes.length}{" "}
                {cartasRecientes.length === 1 ? "carta" : "cartas"}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                const siguiente = !silenciado;
                setSilenciado(siguiente);
                if (!siguiente) {
                  asegurarAudioContext();
                }
              }}
              aria-label={silenciado ? "Activar sonidos mágicos" : "Silenciar sonidos mágicos"}
              title={silenciado ? "Activar sonidos" : "Silenciar sonidos"}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-slate-900/50 text-sm text-amber-100 backdrop-blur-md transition hover:border-amber-200/40 hover:bg-slate-800/70"
            >
              {silenciado ? "🔇" : "🔊"}
            </button>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="relative z-10 mx-auto mt-8 max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Tarjeta izquierda: Formulario glassmorphism sticky */}
          <section className="no-print rounded-2xl border border-white/10 bg-slate-900/50 p-6 shadow-2xl backdrop-blur-md lg:sticky lg:top-8 lg:col-span-5">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-semibold text-white">
                  ✍️ Escribe tu carta
                </h2>
                <p className="mt-1 text-sm text-amber-200/80">
                  Los elfos la entregarán enseguida
                </p>
              </div>
              <span className="text-xl" aria-hidden="true">
                🎄
              </span>
            </div>

            <form onSubmit={manejarEnvio} className="space-y-4">
              <div>
                <label
                  htmlFor="nombre"
                  className="mb-1.5 block text-xs font-medium text-slate-200"
                >
                  Tu nombre
                </label>
                <input
                  id="nombre"
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. Sofía"
                  maxLength={60}
                  disabled={cartaEnviadaSesion}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3.5 py-2.5 text-sm text-white backdrop-blur-md placeholder:text-slate-400 focus:border-amber-300/70 focus:outline-none focus:ring-2 focus:ring-amber-300/20 disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="ciudad"
                  className="mb-1.5 block text-xs font-medium text-slate-200"
                >
                  Tu ciudad
                </label>
                <input
                  id="ciudad"
                  type="text"
                  value={ciudad}
                  onChange={(e) => setCiudad(e.target.value)}
                  placeholder="Ej. Toluca, México"
                  maxLength={80}
                  disabled={cartaEnviadaSesion}
                  className="w-full rounded-xl border border-white/10 bg-slate-900/50 px-3.5 py-2.5 text-sm text-white backdrop-blur-md placeholder:text-slate-400 focus:border-amber-300/70 focus:outline-none focus:ring-2 focus:ring-amber-300/20 disabled:opacity-60"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="carta"
                    className="block text-xs font-medium text-slate-200"
                  >
                    Tu carta para Santa
                  </label>
                  <span className="text-xs text-slate-400">
                    {carta.length} / {MAX_CARACTERES}
                  </span>
                </div>
                <textarea
                  id="carta"
                  rows={5}
                  value={carta}
                  onChange={(e) => setCarta(e.target.value)}
                  placeholder="Querido Santa, este año..."
                  maxLength={MAX_CARACTERES}
                  disabled={cartaEnviadaSesion}
                  className="w-full resize-none rounded-xl border border-white/10 bg-slate-900/50 px-3.5 py-2.5 text-sm text-white backdrop-blur-md placeholder:text-slate-400 focus:border-amber-300/70 focus:outline-none focus:ring-2 focus:ring-amber-300/20 disabled:opacity-60"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-400/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
                  {error}
                </div>
              )}

              {/* Área de botón con fade-out y mensaje de confirmación con fade-in */}
              <div className="relative min-h-[48px]">
                <button
                  type="submit"
                  disabled={enviando || cartaEnviadaSesion}
                  className={`w-full cursor-pointer rounded-xl bg-gradient-to-b from-[#d93829] to-[#a91d14] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-950/50 transition-all duration-700 ease-out hover:from-[#e34435] hover:to-[#b82218] disabled:cursor-not-allowed ${
                    cartaEnviadaSesion
                      ? "pointer-events-none scale-95 opacity-0"
                      : "scale-100 opacity-100"
                  }`}
                >
                  {enviando ? (
                    <span className="carga-navidad inline-flex items-center justify-center gap-2">
                      <span>✨</span>
                      <span>{MENSAJES_CARGA[indiceCarga]}</span>
                    </span>
                  ) : (
                    "Enviar carta al Polo Norte 📮"
                  )}
                </button>

                <div
                  aria-live="polite"
                  className={`absolute inset-0 flex items-center justify-center rounded-xl border border-amber-200/30 bg-amber-100/10 px-4 py-2 text-center text-xs font-medium text-amber-100 backdrop-blur-md transition-all duration-700 ease-out ${
                    cartaEnviadaSesion
                      ? "scale-100 opacity-100"
                      : "pointer-events-none scale-95 opacity-0"
                  }`}
                >
                  ✨ ¡Tu carta fue enviada con éxito al Polo Norte! Disfruta tu postal.
                </div>
              </div>
            </form>

            {/* Sugerencias rápidas */}
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="mb-2 text-xs font-medium text-slate-300">
                Sugerencias rápidas
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGERENCIAS_RAPIDAS.map((sugerencia) => (
                  <button
                    key={sugerencia.etiqueta}
                    type="button"
                    disabled={cartaEnviadaSesion}
                    onClick={() => setCarta(sugerencia.texto)}
                    className="cursor-pointer rounded-full border border-white/10 bg-slate-900/50 px-3 py-1 text-xs text-slate-200 backdrop-blur-md transition hover:border-amber-200/40 hover:bg-slate-800/70 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sugerencia.etiqueta}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Tarjeta derecha: Postal de respuesta y Cartas recientes */}
          <section className="lg:col-span-7">
            <div className="no-print mb-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPestana("postal")}
                className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold backdrop-blur-md transition ${
                  pestana === "postal"
                    ? "bg-amber-200/20 text-amber-100 ring-1 ring-amber-200/40"
                    : "border border-white/10 bg-slate-900/50 text-slate-300 hover:bg-slate-800/60"
                }`}
              >
                📮 Postal de Santa
              </button>
              <button
                type="button"
                onClick={() => {
                  setPestana("recientes");
                  void cargarCartasRecientes();
                }}
                className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold backdrop-blur-md transition ${
                  pestana === "recientes"
                    ? "bg-amber-200/20 text-amber-100 ring-1 ring-amber-200/40"
                    : "border border-white/10 bg-slate-900/50 text-slate-300 hover:bg-slate-800/60"
                }`}
              >
                📜 Cartas recientes ({cartasRecientes.length})
              </button>
            </div>

            {pestana === "postal" ? (
              <>
                <div
                  id="postal-imprimible"
                  className="postal-borde-navideno rounded-2xl p-[8px] shadow-2xl"
                >
                  <div className="postal-papel relative rounded-xl p-6 text-stone-800 sm:p-8">
                    {/* Cabecera de la postal */}
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div>
                        <h2 className="font-serif text-xl font-bold text-stone-900 sm:text-2xl">
                          📮 Correo Oficial del Polo Norte
                        </h2>
                        <p className="mt-0.5 text-sm text-stone-600">
                          {postalActual
                            ? `Para: ${postalActual.nombre} (${postalActual.ciudad})`
                            : "Para: Ti (Esperando tu carta)"}
                        </p>
                      </div>

                      {/* Matasellos */}
                      <div
                        aria-hidden="true"
                        className="flex shrink-0 items-center gap-1.5 opacity-80"
                      >
                        <svg viewBox="0 0 88 52" className="h-12 w-20">
                          <path
                            d="M2 14 Q14 10 26 14 T50 14"
                            stroke="#57534e"
                            strokeWidth="1.2"
                            fill="none"
                          />
                          <path
                            d="M2 22 Q14 18 26 22 T50 22"
                            stroke="#57534e"
                            strokeWidth="1.2"
                            fill="none"
                          />
                          <path
                            d="M2 30 Q14 26 26 30 T50 30"
                            stroke="#57534e"
                            strokeWidth="1.2"
                            fill="none"
                          />
                          <circle
                            cx="62"
                            cy="26"
                            r="20"
                            fill="none"
                            stroke="#57534e"
                            strokeWidth="1.4"
                          />
                          <circle
                            cx="62"
                            cy="26"
                            r="14"
                            fill="none"
                            stroke="#57534e"
                            strokeWidth="1"
                            strokeDasharray="2 2"
                          />
                          <text
                            x="62"
                            y="24"
                            textAnchor="middle"
                            fontSize="5.5"
                            fill="#44403c"
                            fontWeight="bold"
                          >
                            POLO NORTE
                          </text>
                          <text
                            x="62"
                            y="32"
                            textAnchor="middle"
                            fontSize="4.5"
                            fill="#57534e"
                          >
                            SELLO OFICIAL
                          </text>
                        </svg>
                      </div>
                    </div>

                    {/* Ilustración panorámica SVG */}
                    <div className="mb-5">
                      <EscenaActiva />
                    </div>

                    {/* Cuerpo de la postal */}
                    {enviando ? (
                      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-amber-300/80 bg-white/60 px-6 py-10 text-center">
                        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-xl shadow-inner carga-navidad">
                          🪶
                        </div>
                        <p className="carga-navidad font-serif text-base font-medium text-stone-700">
                          {MENSAJES_CARGA[indiceCarga]}
                        </p>
                      </div>
                    ) : postalActual ? (
                      <div className="min-h-[120px] text-[15px] leading-relaxed text-stone-800">
                        {renderizarCuerpoPostal()}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-stone-300 bg-white/60 p-6 text-center text-sm text-stone-600">
                        Completa el formulario de la izquierda y envíalo al Polo
                        Norte para recibir tu postal navideña personalizada.
                      </div>
                    )}

                    {/* Fecha estampada (es-MX) y sello de lacre rojo en relieve */}
                    <div className="mt-7 flex items-center justify-between gap-4 border-t border-stone-300/60 pt-4">
                      <div className="text-left">
                        {postalActual ? (
                          <p className="font-serif text-xs tracking-wide text-stone-600 italic">
                            Estampado en el Polo Norte ·{" "}
                            {formatearFechaEsMX(postalActual.fecha)}
                          </p>
                        ) : (
                          <p className="font-serif text-xs text-stone-400 italic">
                            Servicio Postal del Polo Norte
                          </p>
                        )}
                      </div>

                      <div
                        aria-hidden="true"
                        className="sello-cera flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-red-200/45 font-serif text-sm font-bold text-amber-100/95 shadow-inner">
                          S
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botón centrado para descargar en PDF con pulso sutil solo al terminar typewriter */}
                {postalActual && !enviando && (
                  <div className="no-print mt-5 flex justify-center">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className={`cursor-pointer rounded-xl border border-amber-200/35 bg-slate-900/60 px-6 py-2.5 text-sm font-medium text-amber-100 backdrop-blur-md transition hover:border-amber-200/70 hover:bg-slate-800/80 ${
                        isTypingComplete ? "btn-pdf-listo" : "opacity-80"
                      }`}
                    >
                      Descarga tu postal en PDF
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="no-print rounded-2xl border border-white/10 bg-slate-900/50 p-6 shadow-2xl backdrop-blur-md">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">
                    📜 Cartas recientes
                  </h2>
                  <button
                    type="button"
                    onClick={() => void cargarCartasRecientes()}
                    disabled={cargandoRecientes}
                    className="cursor-pointer rounded-lg border border-white/10 bg-slate-900/50 px-3 py-1 text-xs text-slate-200 backdrop-blur-md transition hover:bg-slate-800/70 disabled:opacity-50"
                  >
                    {cargandoRecientes ? "Actualizando..." : "Actualizar"}
                  </button>
                </div>

                {cargandoRecientes && cartasRecientes.length === 0 ? (
                  <p className="text-sm text-slate-300">
                    Cargando cartas recientes...
                  </p>
                ) : cartasRecientes.length === 0 ? (
                  <p className="text-sm text-slate-300">
                    Aún no hay cartas guardadas. ¡Sé el primero en escribirle a Santa!
                  </p>
                ) : (
                  <div className="space-y-3">
                    {cartasRecientes.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/10 bg-slate-900/50 p-4 backdrop-blur-md"
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-amber-200">
                            {item.nombre} · {item.ciudad}
                          </span>
                          {item.createdAt && (
                            <span className="text-xs text-slate-400">
                              {formatearFechaEsMX(item.createdAt)}
                            </span>
                          )}
                        </div>
                        <p className="line-clamp-3 text-xs leading-relaxed text-slate-300">
                          {item.respuesta.replace(/\*/g, "")}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setEscenaIndice(
                              Math.floor(Math.random() * ESCENAS_SVG.length)
                            );
                            setAnimarEscritura(false);
                            setIsTypingComplete(true);
                            setPostalActual({
                              id: item.id,
                              nombre: item.nombre,
                              ciudad: item.ciudad,
                              carta: "",
                              respuesta: item.respuesta,
                              fecha: item.createdAt || new Date().toISOString(),
                            });
                            setPestana("postal");
                          }}
                          className="mt-2 cursor-pointer text-xs font-medium text-amber-300 hover:underline"
                        >
                          Ver en postal →
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
