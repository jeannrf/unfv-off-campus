import type { Metadata } from "next";
import Link from "next/link";
import { ReadPage } from "@/components/site/read-page";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacidadPage() {
  return (
    <ReadPage
      title="Política de privacidad"
      intro={<p>Qué datos guarda OFF CAMPUS, quién puede verlos y cuánto tiempo se conservan. Sin letra pequeña.</p>}
      updated="25 de diciembre de 2026"
    >
      <h2>Lo esencial</h2>
      <ul>
        <li>Los reportes <strong>nunca se publican</strong>. No hay muro, listados públicos ni comentarios.</li>
        <li>En el panel solo los leen <strong>administradores autorizados uno por uno</strong>, y cada lectura queda registrada.</li>
        <li>No pedimos nombre, teléfono ni cuenta. El <strong>correo de contacto es opcional</strong>: sin él, tu reporte es anónimo.</li>
        <li>El equipo <strong>puede comunicar un caso a las autoridades</strong>.</li>
        <li>Los reportes revisados <strong>se eliminan</strong> al cumplirse su plazo de conservación.</li>
      </ul>

      <h2>Quiénes somos</h2>
      <p>OFF CAMPUS es un proyecto estudiantil para la comunidad de la Universidad Nacional Federico Villarreal. No es un canal oficial de la universidad. En esta página, «el equipo» son los estudiantes que administran la plataforma y revisan los reportes.</p>

      <h2>Qué datos guardamos</h2>
      <h3>En todo reporte</h3>
      <ul>
        <li>El tipo de situación y tu descripción.</li>
        <li>El lugar y la fecha aproximada, solo si los indicas.</li>
        <li>La fecha de recepción y el historial del caso: cambios de estado, mensajes que te envía el equipo y notas internas, que tú no ves en el seguimiento.</li>
      </ul>
      <h3>Tu correo, solo si lo dejas</h3>
      <p>Se cifra antes de guardarse y se almacena separado de tu relato. Lo pueden ver los administradores, y cada vez que alguien lo abre queda registrado. Se usa para escribirte sobre tu caso.</p>
      <h3>Imágenes</h3>
      <p>Aceptamos JPG, PNG y WEBP. Guardamos una copia nueva, sin datos ocultos (ubicación, fecha, modelo del celular) ni el nombre del archivo, y descartamos el original. El equipo ve todo lo que aparece en la imagen.</p>
      <h3>Audios</h3>
      <p>Tu dispositivo los comprime antes de enviarlos: solo llega el sonido, sin el nombre del archivo ni sus datos ocultos. El equipo escucha todo lo que contienen, y <strong>una voz puede identificar a una persona</strong> aunque el reporte sea anónimo.</p>
      <h3>Tu código de seguimiento</h3>
      <p>No lo guardamos: solo una huella que no permite reconstruirlo. Si lo pierdes, no podemos recuperarlo.</p>
      <h3>Datos técnicos</h3>
      <p>No guardamos tu dirección IP. Para frenar abusos usamos una huella que cambia cada día y por sí sola no revela tu dirección. Las páginas públicas no usan cookies; el panel de administradores sí, solo para mantener su sesión.</p>

      <h2>Para qué los usamos</h2>
      <p>Para revisar tu reporte, darle seguimiento, responderte y, si corresponde, comunicar el caso a las autoridades. El equipo también ve totales, como cuántos reportes llegan por semana. No usamos analítica ni publicidad, no vendemos tus datos y no enviamos testimonios ni evidencias por notificaciones automáticas.</p>

      <h2>Quién puede verlos</h2>
      <ul>
        <li><strong>Administradores:</strong> leen los reportes, las evidencias y los correos de contacto. Entran con una cuenta de Google autorizada.</li>
        <li><strong>Superadministradores:</strong> además autorizan a los administradores, revisan el historial de cambios, pausan la recepción y definen cuánto tiempo se conservan los reportes.</li>
        <li><strong>Desarrolladores:</strong> quienes mantienen la plataforma tienen acceso técnico a los sistemas donde están los datos, para operarla y atender pedidos de borrado. Ese acceso no pasa por el panel, así que no aparece en su historial.</li>
      </ul>
      <p>En el panel, cada vez que alguien abre un reporte, un correo de contacto o una evidencia queda registrado en un historial que no se puede borrar desde ahí. Leer los mensajes y notas del equipo no se registra por separado.</p>

      <h2>Con quién se comparten</h2>
      <ul>
        <li><strong>Autoridades:</strong> el equipo puede comunicarles un caso. Eso puede incluir lo que contaste, tus evidencias y, si lo dejaste, tu correo.</li>
        <li><strong>Proveedores que alojan la plataforma:</strong> Vercel (sitio web) y Supabase (base de datos y archivos). Sus servidores pueden estar fuera del Perú.</li>
      </ul>
      <p>No compartimos tus datos con nadie más.</p>

      <h2>Cuánto tiempo se conservan</h2>
      <ul>
        <li><strong>Reportes en revisión:</strong> se conservan mientras sigan abiertos.</li>
        <li><strong>Reportes revisados:</strong> se eliminan con sus evidencias y su correo cuando pasa el plazo de conservación desde su última actualización. Por defecto son 730 días; un superadministrador puede fijarlo entre 90 días y 10 años.</li>
        <li><strong>Código de seguimiento:</strong> caduca a los 365 días del envío. El equipo puede anularlo antes, y también deja de funcionar si el reporte se elimina.</li>
        <li><strong>Historial de cambios del panel:</strong> no tiene plazo de borrado. Registra quién hizo qué y cuándo, sin el contenido de los reportes.</li>
      </ul>

      <h2>Tus derechos y el borrado de datos</h2>
      <p>La Ley N.º 29733, Ley de Protección de Datos Personales, reconoce tus derechos de acceso, rectificación, cancelación y oposición.</p>
      <p>Todavía no tenemos una dirección pública de contacto; la añadiremos aquí cuando exista. Por ahora, si dejaste un correo y el equipo te escribe, puedes responder ese mensaje para pedir que se borre tu correo o todo tu reporte. Indica la <strong>referencia</strong> (empieza con OC-) y <strong>no envíes tu código privado</strong>.</p>
      <p>Un desarrollador hace el borrado a mano. No se puede deshacer y no alcanza a lo que ya se haya comunicado a las autoridades. Si nadie lo pide, tus datos se eliminan al cumplirse el plazo de conservación.</p>

      <h2>Sobre el anonimato</h2>
      <p>Hacemos lo posible para que no se te pueda identificar, pero no prometemos un anonimato absoluto. Los proveedores registran datos técnicos mínimos para funcionar y protegerse de ataques. Además, tu relato, tus imágenes o tu voz pueden permitir que alguien deduzca quién eres; si eso te preocupa, omite los detalles que solo tú conocerías.</p>

      <h2>Cambios en esta política</h2>
      <p>Si cambia, publicaremos aquí la nueva versión con su fecha.</p>
      <p><Link href="/terminos">Leer los términos de uso</Link></p>
    </ReadPage>
  );
}
