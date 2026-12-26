import type { Metadata } from "next";
import Link from "next/link";
import { ReadPage } from "@/components/site/read-page";

export const metadata: Metadata = { title: "Términos de uso" };

export default function TerminosPage() {
  return (
    <ReadPage title="Términos de uso" intro={<p>Reglas simples para que OFF CAMPUS siga siendo un espacio seguro.</p>} updated="25 de diciembre de 2026">
      <h2>Qué es OFF CAMPUS</h2>
      <p>Un sistema privado para recibir, revisar y dar seguimiento a reportes sobre situaciones que afectan a la comunidad de la Universidad Nacional Federico Villarreal. Es un proyecto estudiantil, no un canal oficial de la universidad, y no reemplaza a las autoridades ni a los procedimientos formales.</p>

      <h2>Qué no es</h2>
      <ul>
        <li>No es una red social ni un muro de confesiones: nada se publica.</li>
        <li>No determina la culpabilidad de nadie. Un reporte es un relato que personas autorizadas revisan.</li>
        <li>No es un servicio de emergencias. Si estás en peligro inmediato, llama a la Central 105 de la Policía Nacional del Perú.</li>
      </ul>

      <h2>Al enviar un reporte, te comprometes a</h2>
      <ul>
        <li>Contar hechos que consideras verdaderos según tu conocimiento.</li>
        <li>Evitar datos personales de terceros que no sean necesarios.</li>
        <li>No usar la plataforma para acosar, difamar o suplantar a otras personas.</li>
        <li>No subir archivos con software malicioso ni contenido ajeno al caso.</li>
      </ul>

      <h2>Tu reporte y tu código</h2>
      <ul>
        <li>Puedes adjuntar hasta 5 imágenes o audios, solo al enviarlo. Después no se puede editar: si tienes información nueva, envía otro.</li>
        <li>El código privado se muestra una sola vez. Quien lo tenga puede ver el estado y los mensajes del equipo, así que no lo compartas.</li>
        <li>Cuánto tiempo se conserva y cómo se borra está en la <Link href="/privacidad">política de privacidad</Link>.</li>
      </ul>

      <h2>Qué hace el equipo con tu reporte</h2>
      <p>Lo revisa y, cuando termina, lo marca como revisado. Cada paso queda registrado. El equipo puede responderte con mensajes en el seguimiento y, si dejaste un correo, también escribirte ahí. Además, puede comunicar el caso a las autoridades. No garantizamos una respuesta ni un resultado determinado.</p>

      <h2>Uso indebido</h2>
      <p>La plataforma limita el número de envíos y consultas para impedir abusos automatizados, y el equipo puede pausar la recepción de reportes. Los reportes que incumplan estos términos pueden marcarse como revisados sin más trámite.</p>
    </ReadPage>
  );
}
