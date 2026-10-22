import Legal from '@/components/Legal';
import { LEGAL } from '@/lib/formato';

export const metadata = { title: 'Política de privacidad' };

export default function Pagina() {
  return (
    <Legal titulo="Política de privacidad" actualizado="octubre de 2026">
      <p>Responsable de los datos: {LEGAL.titular}, {LEGAL.domicilio}.</p>
      <p>En ASTUTODN cuidamos tus datos personales conforme a la Ley 25.326 de Protección de los Datos Personales.</p>

      <h2>Qué datos pedimos y para qué</h2>
      <ul>
        <li>Nombre, teléfono y email: para gestionar tu pedido y avisarte su estado.</li>
        <li>DNI, dirección, ciudad y código postal: solo si elegís envío, porque los pide el transporte.</li>
        <li>No guardamos los datos de tu tarjeta: los pagos con tarjeta los procesa Mercado Pago.</li>
      </ul>

      <h2>Con quién los compartimos</h2>
      <p>Solo con quienes hacen posible tu compra: Mercado Pago para el pago y el transporte elegido para el envío. No vendemos ni cedemos tus datos.</p>

      <h2>Tus derechos</h2>
      <p>Podés pedir ver, corregir o borrar tus datos escribiéndonos{LEGAL.email ? ` a ${LEGAL.email}` : ' por WhatsApp o Instagram'}. La Agencia de Acceso a la Información Pública, en su carácter de órgano de control de la Ley 25.326, tiene la atribución de atender las denuncias y reclamos de quienes resulten afectados en sus derechos por el incumplimiento de las normas vigentes en materia de protección de datos personales.</p>

      <h2>Datos guardados en tu navegador</h2>
      <p>Guardamos en tu navegador el carrito y los datos del último checkout para que no tengas que escribirlos de nuevo. Podés borrarlos limpiando los datos del sitio.</p>
    </Legal>
  );
}
