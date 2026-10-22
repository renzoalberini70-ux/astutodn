import Link from 'next/link';
import Legal from '@/components/Legal';
import { DEFENSA_CONSUMIDOR, LEGAL, LOCAL } from '@/lib/formato';

export const metadata = { title: 'Términos y condiciones' };

export default function Pagina() {
  return (
    <Legal titulo="Términos y condiciones" actualizado="octubre de 2026">
      <p>Estos términos regulan las compras realizadas en la tienda online de <b>ASTUTODN · Astuto Urbano</b>. Al comprar en este sitio aceptás estas condiciones.</p>

      <h2>Quiénes somos</h2>
      <ul>
        <li>Titular: {LEGAL.titular}</li>
        {LEGAL.cuit && <li>CUIT: {LEGAL.cuit}</li>}
        <li>Domicilio: {LEGAL.domicilio}</li>
        {LEGAL.email && <li>Email: {LEGAL.email}</li>}
      </ul>

      <h2>Precios y stock</h2>
      <p>Los precios están expresados en pesos argentinos e incluyen IVA. Pueden cambiar sin aviso, pero se respeta el precio que figuraba al momento de confirmar la compra. Las prendas están sujetas a disponibilidad de stock; si una prenda se agota después de tu compra, te ofrecemos un cambio o el reintegro total.</p>

      <h2>Medios de pago</h2>
      <p>Aceptamos pagos con Mercado Pago (tarjetas de crédito, débito y dinero en cuenta) y transferencia bancaria. Pagando con transferencia bancaria tenés el descuento informado en la web, que se aplica solo sobre las prendas. Los pedidos por transferencia se confirman cuando recibimos el pago; hasta entonces la prenda sigue disponible en la tienda.</p>

      <h2>Envíos y retiro</h2>
      <p>Podés retirar sin costo en el local ({LOCAL}), o recibir tu compra en cualquier parte del país a domicilio o en sucursal, por Vía Cargo, Correo Argentino o Bus Pack. El costo del envío se informa antes de pagar y depende de la cantidad de prendas. Los plazos de entrega son estimados y dependen del transporte. Al despachar te enviamos el número de seguimiento.</p>

      <h2>Cambios, devoluciones y arrepentimiento</h2>
      <p>Tenés derecho a revocar la compra dentro de los 10 días corridos desde que recibís la prenda, desde el <Link href="/arrepentimiento">Botón de arrepentimiento</Link>. Los cambios por talle o color se rigen por nuestra <Link href="/cambios-y-devoluciones">política de cambios y devoluciones</Link>.</p>

      <h2>Defensa del consumidor</h2>
      <p>Ante cualquier problema, escribinos primero y lo resolvemos. También podés hacer un reclamo ante la autoridad: <a href={DEFENSA_CONSUMIDOR} target="_blank" rel="noopener noreferrer">Defensa de las y los consumidores. Para reclamos ingresá acá</a>.</p>
    </Legal>
  );
}
