package com.astutodn.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.OffsetDateTime;
import java.util.List;

/** Pedidos y pagos (JSON). */
public final class PedidoDtos {
    private PedidoDtos() {}

    public record ItemPedidoRequest(
            @NotNull Long productoId,
            @NotNull Long colorId,
            @NotBlank @Size(max = 10) String talle,
            @Min(value = 1, message = "La cantidad mínima es 1") @Max(value = 9, message = "Máximo 9 unidades por prenda") int cantidad) {}

    public record PedidoRequest(
            @NotBlank(message = "Poné tu nombre") @Size(max = 120) String nombre,
            @NotBlank(message = "Poné un WhatsApp o teléfono") @Size(max = 40) String telefono,
            @Email(message = "El email no es válido") @Size(max = 160) String email,
            @NotBlank @Pattern(regexp = "RETIRO|ENVIO", message = "Elegí cómo recibís el pedido") String entrega,
            @Size(max = 255) String direccion,
            @Size(max = 500) String nota,
            @Pattern(regexp = "MERCADOPAGO|TRANSFERENCIA", message = "Elegí cómo pagás") String metodo,
            // Solo para envíos
            @Size(max = 20) String dni,
            @Size(max = 60) String provincia,
            @Size(max = 80) String ciudad,
            @Size(max = 10) String codigoPostal,
            @Pattern(regexp = "VIACARGO|CORREO|BUSPACK", message = "Elegí un transporte") String transporte,
            @Pattern(regexp = "DOMICILIO|SUCURSAL", message = "Elegí domicilio o sucursal") String modalidad,
            @NotEmpty(message = "El carrito está vacío") @Size(max = 30) List<@Valid ItemPedidoRequest> items) {}

    /** Respuesta al crear el pedido: con Mercado Pago la tienda redirige a urlPago; con transferencia urlPago es null. */
    public record CheckoutDto(String codigo, String urlPago, String metodo) {}

    /** Datos públicos para transferir (alias, CVU, titular) y % de descuento. */
    public record TransferenciaDto(String alias, String cvu, String titular, int descuento) {}

    /** Envío del pedido. costo null = a cotizar. */
    public record EnvioDto(String transporte, String transporteNombre, String modalidad, Long costo,
                           String provincia, String ciudad, String codigoPostal,
                           String seguimiento, String seguimientoUrl, OffsetDateTime despachadoEn) {}

    public record PedidoItemDto(Long productoId, String nombre, String color, String talle, int cantidad, long precioUnitario) {}

    /** Lo que ve el comprador al volver de Mercado Pago (sin datos personales). */
    public record PedidoPublicoDto(String codigo, String estado, String entrega, String metodo, long total, long descuento,
                                   TransferenciaDto transferencia, EnvioDto envio, OffsetDateTime creadoEn,
                                   List<PedidoItemDto> items) {}

    /** Lo que ve el dueño en el panel. */
    public record PedidoDto(Long id, String codigo, String estado, String nombre, String telefono, String email,
                            String entrega, String direccion, String nota, String metodo, long total, long descuento,
                            String mpPagoId, String mpEstado, boolean stockDescontado,
                            OffsetDateTime creadoEn, String dni, EnvioDto envio, List<PedidoItemDto> items) {}

    /** El dueño despacha: carga el número de guía que le dio el transporte. */
    public record DespachoRequest(@NotBlank(message = "Poné el número de seguimiento") @Size(max = 60) String seguimiento,
                                  @Pattern(regexp = "VIACARGO|CORREO|BUSPACK") String transporte) {}

    public record EstadoPedidoRequest(@NotBlank @Pattern(regexp = "PAGADO|DESPACHADO|ENTREGADO|CANCELADO|PENDIENTE", message = "Estado inválido") String estado) {}
}
