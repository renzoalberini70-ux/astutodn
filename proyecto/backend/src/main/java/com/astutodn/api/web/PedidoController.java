package com.astutodn.api.web;

import com.astutodn.api.dto.PedidoDtos.*;
import com.astutodn.api.service.EnvioService;
import com.astutodn.api.service.PedidoService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PedidoController {
    private static final Logger log = LoggerFactory.getLogger(PedidoController.class);
    private final PedidoService pedidos;
    private final EnvioService envios;

    public PedidoController(PedidoService pedidos, EnvioService envios) {
        this.pedidos = pedidos;
        this.envios = envios;
    }

    /** /api/envios?cp=3000&subtotal=45900&unidades=3 — precios de envío (y si ya es gratis) para ese código postal. */
    @GetMapping("/envios")
    public EnvioService.Cotizacion cotizarEnvio(@RequestParam String cp, @RequestParam(defaultValue = "0") long subtotal,
                                                @RequestParam(defaultValue = "1") int unidades) {
        return envios.cotizar(cp, Math.max(0, subtotal), Math.max(1, Math.min(unidades, 999)));
    }

    /** Precios de envío y monto para envío gratis (barra superior, carrito). */
    @GetMapping("/envios/config")
    public EnvioService.Config configEnvio() {
        return envios.config();
    }

    // ── Tienda ──

    /** Crea el pedido y devuelve el link de pago de Mercado Pago. */
    @PostMapping("/pedidos")
    public CheckoutDto crear(@Valid @RequestBody PedidoRequest req) {
        return pedidos.crear(req);
    }

    /** Alias, CVU, titular y % de descuento por transferencia (para mostrar en el checkout). */
    @GetMapping("/pagos/transferencia")
    public ResponseEntity<TransferenciaDto> transferencia() {
        TransferenciaDto t = pedidos.datosTransferencia();
        return t == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(t);
    }

    /** /api/pedidos/AB12CD34?pagoId=123 — la página de resultado confirma el pago contra Mercado Pago. */
    @GetMapping("/pedidos/{codigo}")
    public PedidoPublicoDto consultar(@PathVariable String codigo, @RequestParam(required = false) String pagoId) {
        return pedidos.consultar(codigo, pagoId);
    }

    /**
     * Webhook de Mercado Pago. Acepta el formato nuevo ({"type":"payment","data":{"id":"…"}})
     * y el viejo (?topic=payment&id=…). Siempre responde 200 para que Mercado Pago no reintente sin fin.
     */
    @PostMapping("/pagos/webhook")
    public ResponseEntity<Void> webhook(@RequestParam Map<String, String> query,
                                        @RequestBody(required = false) Map<String, Object> cuerpo) {
        try {
            String tipo = query.getOrDefault("type", query.get("topic"));
            String id = query.getOrDefault("data.id", query.get("id"));
            if (cuerpo != null) {
                if (tipo == null && cuerpo.get("type") != null) tipo = cuerpo.get("type").toString();
                if (cuerpo.get("data") instanceof Map<?, ?> data && data.get("id") != null) id = data.get("id").toString();
            }
            if ("payment".equals(tipo)) pedidos.notificacion(id);
        } catch (Exception e) {
            log.error("Error procesando aviso de Mercado Pago", e);
        }
        return ResponseEntity.ok().build();
    }

    // ── Panel ──

    @GetMapping("/admin/pedidos")
    public List<PedidoDto> listar(@RequestParam(required = false) String estado) {
        return pedidos.listar(estado);
    }

    @GetMapping("/admin/pedidos/pendientes")
    public Map<String, Long> pendientes() {
        return Map.of("pagadosSinEntregar", pedidos.pendientesDeEntregar());
    }

    /** Botón "Actualizar" del panel: revisa en Mercado Pago los pedidos pendientes. */
    @PostMapping("/admin/pedidos/revisar")
    public List<PedidoDto> revisar() {
        pedidos.revisarPendientes();
        return pedidos.listar(null);
    }

    @PatchMapping("/admin/pedidos/{id}/despacho")
    public void despachar(@PathVariable Long id, @Valid @RequestBody DespachoRequest req) {
        pedidos.despachar(id, req);
    }

    @PatchMapping("/admin/pedidos/{id}/estado")
    public void estado(@PathVariable Long id, @Valid @RequestBody EstadoPedidoRequest req) {
        pedidos.cambiarEstado(id, req.estado());
    }
}
