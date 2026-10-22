package com.astutodn.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Jwt jwt, Admin admin, Cors cors, Fotos fotos, Seed seed, Mp mp, Transferencia transferencia, Envio envio) {
    public record Jwt(String secret, int horas) {}
    public record Admin(String email, String password, String nombre) {}
    public record Cors(List<String> origins) {}
    public record Fotos(int ladoMaximo, float calidadJpeg) {}
    public record Seed(boolean enabled, String dir) {}
    /**
     * Envío por tramos de cantidad de prendas, igual para todo el país.
     * tramos = "hastaPrendas:sucursal:domicilio;..." (ej "2:7900:10900;4:10900:13900;99:13900:16900").
     * gratisDesde = monto de prendas para envío gratis (0 = sin envío gratis).
     */
    public record Envio(String tramos, long gratisDesde) {}
    /** Datos para pagar por transferencia (se muestran al comprador) y % de descuento. */
    public record Transferencia(String alias, String cvu, String titular, int descuento) {
        public boolean configurada() { return alias != null && !alias.isBlank(); }
    }
    /** Mercado Pago (Checkout Pro). Sin access token, la tienda no ofrece pago online. */
    public record Mp(String accessToken, String tiendaUrl, String webhookUrl, String nombreResumen) {
        public boolean configurado() { return accessToken != null && !accessToken.isBlank(); }
    }
}
