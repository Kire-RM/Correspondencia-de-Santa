export interface CartaInput {
  nombre: string;
  ciudad: string;
  carta: string;
}

export interface CartaGuardada extends CartaInput {
  id: string;
  respuesta: string;
  fecha: any;
}

type PlantillaSanta = (datos: CartaInput) => string;

const PLANTILLAS_SANTA: PlantillaSanta[] = [
  ({ nombre, ciudad }) =>
    `Querido/a ${nombre} en ${ciudad}:

¡Jo, jo, jo! Muchas gracias por tu hermosa carta. Esta mañana, mientras tomaba un chocolate caliente junto a la chimenea del Polo Norte, los elfos llegaron corriendo con tu sobre entre las manos.

He anotado tu mensaje con mucho cariño en mi gran libro dorado. Rodolfo ya está practicando sus vuelos nocturnos y el trineo está casi listo para cruzar los cielos rumbo a ${ciudad}.

Sigue compartiendo alegría con quienes te rodean. ¡Nos vemos muy pronto en Nochebuena!

Con todo mi cariño,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `¡Hola, ${nombre}! Qué alegría recibir noticias tuyas desde ${ciudad}.

Agradezco de corazón que te hayas tomado el tiempo de escribirme. En el taller, los elfos no paran de envolver regalos y cantar villancicos, pero hicieron una pausa especial para leer tu carta conmigo.

Ya le pedí a Rodolfo que ilumine bien el camino hacia ${ciudad} para que el trineo no se pierda entre las nubes. Sigue soñando en grande y cuidando a tu familia.

Un abrazo enorme desde el Polo Norte,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `Estimado/a ${nombre} de ${ciudad}:

Tu carta llegó volando hasta mi escritorio nevado y me sacó una gran sonrisa. ¡Gracias por escribirme con tanto entusiasmo!

Los elfos revisaron cada detalle de tu mensaje y ya están preparando todo en el taller. Mientras tanto, yo estoy revisando las riendas del trineo y dándole unas zanahorias extra a Rodolfo para el gran viaje hasta ${ciudad}.

Que la magia de esta temporada llene tu hogar de paz, risas y momentos inolvidables.

Con afecto navideño,
Santa Claus`,

  ({ nombre, ciudad }) =>
    `¡Jo, jo, jo! Saludos hasta ${ciudad}, querido/a ${nombre}.

Muchas gracias por tu carta; cada palabra nos llena de energía aquí en el Polo Norte. Incluso los elfos más ocupados se acercaron a escucharla mientras terminaban de pulir los cascabeles del trineo.

Rodolfo y todo el equipo de renos ya tienen marcada tu ciudad en el mapa estelar. Mantén viva la ilusión y recuerda que los mejores regalos siempre nacen del corazón.

Hasta la noche más mágica del año,
Santa Claus`,
];

/**
 * Genera una respuesta cálida y festiva de Santa Claus.
 * Esta función está aislada para poder reemplazarse fácilmente en el futuro
 * por una llamada a un modelo de IA.
 */
export function generarRespuesta(datos: CartaInput): string {
  const indice =
    (datos.nombre.length + datos.ciudad.length + datos.carta.length) %
    PLANTILLAS_SANTA.length;
  return PLANTILLAS_SANTA[indice](datos);
}
