import Link from 'next/link';
import Legal from '@/components/Legal';
import { LEGAL, LOCAL } from '@/lib/formato';

export const metadata = { title: 'Cambios y devoluciones' };

export default function Pagina() {
  return (
    <Legal titulo="Cambios y devoluciones" actualizado="octubre de 2026">
      <h2>Cambios por talle o color</h2>
      <ul>
        <li>Tenés <b>{LEGAL.diasCambio} días</b> desde que recibís la compra para cambiarla por otro talle, color u otra prenda.</li>
        <li>La prenda tiene que estar sin uso, sin lavar y con sus etiquetas.</li>
        <li>Podés hacer el cambio en el local ({LOCAL}) o por envío. Si es por envío, el costo del envío del cambio corre por cuenta del comprador, salvo que la prenda tenga una falla.</li>
        <li>Si la prenda nueva tiene otro precio, se abona o se reintegra la diferencia.</li>
      </ul>

      <h2>Prendas con falla</h2>
      <p>Si la prenda llegó con una falla o no es la que pediste, escribinos con una foto y la cambiamos sin costo, incluido el envío.</p>

      <h2>Arrepentimiento de la compra (10 días)</h2>
      <p>Si compraste por la web, podés arrepentirte dentro de los <b>10 días corridos</b> desde que recibiste la prenda, sin dar motivos. Lo pedís desde el <Link href="/arrepentimiento">Botón de arrepentimiento</Link> y te damos un código de identificación al instante. La devolución no tiene costo para vos y te reintegramos el total por el mismo medio de pago.</p>

      <h2>Cómo hacerlo</h2>
      <p>Escribinos por WhatsApp o Instagram con tu número de pedido y te indicamos los pasos.</p>
    </Legal>
  );
}
