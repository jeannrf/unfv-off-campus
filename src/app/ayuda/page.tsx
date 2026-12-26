import type { Metadata } from "next";
import Link from "next/link";
import { ReadPage } from "@/components/site/read-page";
import { STATUSES } from "@/lib/domain";

export const metadata: Metadata = { title: "¿Cómo funciona?" };

export default function AyudaPage() {
  return (
    <ReadPage title="¿Cómo funciona?" intro={<p>Todo lo que pasa con tu reporte, desde que lo envías hasta que el equipo termina de revisarlo.</p>}>
      <h2>Antes de empezar</h2>
      <p>No necesitas cuenta. Ten a mano, si quieres, las fotos, capturas o audios que respalden lo ocurrido. El formulario tiene cuatro pasos y no guarda borradores: nada se envía hasta que confirmes al final.</p>
      <p>A veces la recepción puede estar en pausa; si es así, el formulario te lo dirá. Los reportes ya enviados se pueden seguir consultando.</p>

      <h2>Fotos, capturas y audios</h2>
      <p>Puedes adjuntar hasta 5 archivos entre imágenes y audios, solo al enviar el reporte. De cada imagen guardamos una copia nueva, sin datos ocultos como la ubicación o el modelo del celular, y descartamos el archivo que subiste. <strong>Conserva los originales</strong>: podrían hacerte falta si haces una denuncia formal. Si tienes un PDF, adjunta capturas de sus páginas.</p>
      <p>Lo que se ve en la imagen no cambia. Si te preocupa que te identifiquen, tapa nombres, rostros o mensajes antes de subirla.</p>
      <p>Cada audio puede durar hasta 10 minutos. Tu dispositivo lo comprime y le quita los datos ocultos antes de enviarlo, pero la voz se conserva y puede identificar a quien habla. No recibimos videos: adjunta capturas y cuenta en la descripción que lo tienes.</p>

      <h2>Con o sin correo de contacto</h2>
      <p>Al final puedes dejar un correo para que podamos escribirte. Es opcional, se guarda cifrado y separado de tu relato, y solo pueden verlo los administradores autorizados, que son parte del equipo estudiantil.</p>
      <p>Si lo dejas vacío, tu reporte es <strong>anónimo</strong>: no te pedimos ningún dato para identificarte y sigues tu caso solo con el código privado. Ten en cuenta que tu relato, tus imágenes o una voz grabada podrían dar pistas de quién eres.</p>

      <h2>Tu código privado</h2>
      <p>Al enviar, te mostramos un código de 8 letras y números <strong>una sola vez</strong>. Cópialo o guárdalo como foto. Con él consultas el estado en <Link href="/seguimiento">Consultar mi reporte</Link>. No lo guardamos en texto, así que no podemos recuperarlo si lo pierdes. Funciona hasta 365 días desde el envío, salvo que el equipo lo anule antes o el reporte se elimine al cumplirse su plazo de conservación.</p>

      <h2>Los estados de un reporte</h2>
      <ul>
        {STATUSES.map((s) => (
          <li key={s.value}><strong>{s.label}.</strong> {s.public}</li>
        ))}
      </ul>

      <h2>Quién lee tu reporte</h2>
      <p>Solo el equipo autorizado: los administradores y el superadministrador. Cada correo lo autoriza el superadministrador, uno por uno, y cada lectura queda registrada. El equipo puede comunicar un caso a las autoridades; los detalles están en la <Link href="/privacidad">política de privacidad</Link>.</p>

      <h2>Si necesitas ayuda ahora</h2>
      <p>OFF CAMPUS no atiende emergencias. Si estás en peligro inmediato, llama a la <a href="tel:105">Central 105</a> de la Policía Nacional del Perú. Para orientación ante situaciones de violencia, está la <a href="tel:100">Línea 100</a> del Ministerio de la Mujer y Poblaciones Vulnerables.</p>

      <p className="mt-10"><Link href="/reportar">Compartir mi experiencia</Link></p>
    </ReadPage>
  );
}
