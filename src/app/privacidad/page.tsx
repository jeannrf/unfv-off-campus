import type { Metadata } from "next";
import Link from "next/link";
import { ReadPage } from "@/components/site/read-page";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacidadPage() {
  return (
    <ReadPage
      title="Política de privacidad"
      intro={<p>Qué datos guarda OFF CAMPUS, quién puede verlos y cuánto tiempo se conservan. Sin letra pequeña.</p>}
      updated="24 de diciembre de 2026"
    >
      <h2>Lo esencial</h2>
      <ul>
        <li>Los reportes <strong>nunca se publican</strong>. No hay muro, listados públicos ni comentarios.</li>
        <li>Solo los <strong>administradores autorizados</strong> uno por uno pueden leerlos, y cada lectura queda registrada.</li>
        <li>No pedimos nombre, teléfono ni cuenta. El <strong>correo de contacto es opcional</strong>: sin él, tu reporte es anónimo.</li>
        <li>Tus <strong>evidencias</strong> se guardan en almacenamiento privado y solo las abre el equipo autorizado. Cada vez que alguien lo hace, queda registrado.</li>
        <li>Tu <strong>código de seguimiento</strong> no se guarda en texto: solo una huella cifrada. Si lo pierdes, no podemos recuperarlo.</li>
      </ul>

      <h2>Qué datos guardamos</h2>
      <h3>En todo reporte</h3>
      <p>El tipo de situación, la descripción, y si los indicas: el lugar y la fecha aproximada. También la fecha de recepción y el estado del caso.</p>
      <h3>Solo si dejas un correo de contacto</h3>
      <p>El correo que decidas dejar. Se cifra antes de guardarse, se almacena separado del testimonio y únicamente lo pueden ver los administradores autorizados, que son parte del equipo estudiantil. Cada vez que alguien lo abre queda registrado.</p>
      <h3>Evidencias</h3>
      <p>Las imágenes (JPG, PNG, WEBP) que adjuntes. De cada una guardamos una copia nueva sin sus datos ocultos (ubicación, fecha, modelo del celular) ni el nombre que tenía («Imagen 1», «Imagen 2»…), y descartamos el archivo original. El equipo sí ve todo lo que aparece en la imagen.</p>
      <p>Los audios que adjuntes. Tu dispositivo los comprime antes de enviarlos: solo llega el sonido, sin el nombre del archivo ni sus datos ocultos. El equipo escucha todo lo que contienen, y <strong>una voz puede identificar a una persona</strong> aunque el reporte sea anónimo.</p>

      <h2>Lo que no hacemos</h2>
      <ul>
        <li>No usamos herramientas de analítica ni publicidad.</li>
        <li>No enviamos testimonios ni evidencias por correo o notificaciones.</li>
        <li>No guardamos tu dirección IP. Para frenar abusos usamos una huella temporal que cambia cada día y no permite identificarte.</li>
        <li>No vendemos ni compartimos datos con terceros.</li>
      </ul>

      <h2>Sobre el anonimato</h2>
      <p>Hacemos todo lo posible para que no se te pueda identificar, pero no prometemos un anonimato absoluto: los proveedores de infraestructura (alojamiento y base de datos) registran datos técnicos mínimos para operar y protegerse de ataques. Además, el propio contenido de un relato puede permitir que alguien deduzca quién lo escribió; si eso te preocupa, omite detalles que solo tú conocerías.</p>

      <h2>Quién accede y cómo se controla</h2>
      <p>Hay dos roles: administrador y superadministrador, que además decide quién puede ser administrador. Cada acceso a un testimonio, a un contacto o a una evidencia queda registrado en un historial de cambios que nadie puede borrar desde la plataforma. Los permisos se verifican en el servidor y en la base de datos, no solo en la pantalla.</p>

      <h2>Cuánto tiempo se conservan</h2>
      <p>Los reportes ya revisados se eliminan de forma definitiva, junto con sus evidencias, después del plazo de conservación configurado (por defecto, 730 días desde su última actualización). Los códigos de seguimiento caducan después del plazo configurado (por defecto, 365 días).</p>

      <h2>Tus derechos</h2>
      <p>En Perú, la Ley N.º 29733, Ley de Protección de Datos Personales, reconoce tus derechos de acceso, rectificación, cancelación y oposición. Si dejaste un correo de contacto, puedes pedir su eliminación por ese mismo medio cuando el equipo se comunique contigo. En un reporte sin correo no guardamos datos que permitan identificarte.</p>

      <h2>Contacto</h2>
      <p>OFF CAMPUS es un proyecto estudiantil y no un canal oficial de la universidad. Todavía no publicamos una dirección de contacto; la añadiremos aquí cuando exista un canal verificado.</p>
      <p><Link href="/terminos">Leer los términos de uso</Link></p>
    </ReadPage>
  );
}
