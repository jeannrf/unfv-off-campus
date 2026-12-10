import type { Metadata } from "next";
import Link from "next/link";
import { ReadPage } from "@/components/site/read-page";
import { STATUSES } from "@/lib/domain";

export const metadata: Metadata = { title: "¿Cómo funciona?" };

export default function AyudaPage() {
  return (
    <ReadPage title="¿Cómo funciona?" intro={<p>Todo lo que pasa con tu reporte, desde que lo envías hasta que se cierra.</p>}>
      <h2>Antes de empezar</h2>
      <p>No necesitas cuenta. Ten a mano, si quieres, las fotos o documentos que respalden lo ocurrido. El formulario tiene cinco pasos y no guarda borradores: nada se envía hasta que confirmes al final.</p>

      <h2>Anónimo o confidencial</h2>
      <p><strong>Anónimo:</strong> no pedimos ningún dato tuyo. Solo podrás saber cómo va tu caso con el código privado.</p>
      <p><strong>Confidencial:</strong> puedes dejar un correo o teléfono para que el personal institucional pueda escribirte. Es opcional, se guarda cifrado y separado de tu relato, y el equipo estudiantil no puede verlo.</p>

      <h2>Tu código privado</h2>
      <p>Al enviar, te mostramos un código de 25 caracteres <strong>una sola vez</strong>. Cópialo o descárgalo. Con él consultas el estado en <Link href="/seguimiento">Consultar mi reporte</Link>. No lo guardamos en texto, así que no podemos recuperarlo si lo pierdes. También sirve para adjuntar archivos durante la primera hora después del envío.</p>

      <h2>Los estados de un reporte</h2>
      <ul>
        {STATUSES.map((s) => (
          <li key={s.value}><strong>{s.label}.</strong> {s.public}</li>
        ))}
      </ul>

      <h2>Quién lee tu reporte</h2>
      <p>Solo administradores autorizados: integrantes del equipo estudiantil, personal institucional y un superadministrador. Cada correo lo autoriza el superadministrador, uno por uno, y cada lectura queda registrada.</p>

      <h2>Si necesitas ayuda ahora</h2>
      <p>OFF CAMPUS no atiende emergencias. Si estás en peligro inmediato, llama a la Central 105 de la Policía Nacional del Perú. Para orientación ante situaciones de violencia, está la Línea 100 del Ministerio de la Mujer y Poblaciones Vulnerables.</p>

      <p className="mt-10"><Link href="/reportar">Compartir mi experiencia</Link></p>
    </ReadPage>
  );
}
