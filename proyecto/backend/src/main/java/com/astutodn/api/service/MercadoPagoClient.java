package com.astutodn.api.service;

import com.astutodn.api.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.util.List;
import java.util.Map;

/** Cliente mínimo de la API REST de Mercado Pago (Checkout Pro). */
@Component
public class MercadoPagoClient {
    private static final Logger log = LoggerFactory.getLogger(MercadoPagoClient.class);

    private final AppProperties.Mp cfg;
    private final RestClient http;

    public MercadoPagoClient(AppProperties props) {
        this.cfg = props.mp();
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(10_000);
        f.setReadTimeout(20_000);
        this.http = RestClient.builder().baseUrl("https://api.mercadopago.com").requestFactory(f).build();
    }

    public boolean configurado() {
        return cfg != null && cfg.configurado();
    }

    /** Las credenciales viejas de prueba empiezan con TEST- y usan el checkout sandbox. */
    public boolean esPrueba() {
        return configurado() && cfg.accessToken().trim().startsWith("TEST-");
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> crearPreferencia(Map<String, Object> cuerpo, String idempotencia) {
        try {
            return http.post().uri("/checkout/preferences")
                    .header("Authorization", "Bearer " + cfg.accessToken().trim())
                    .header("X-Idempotency-Key", idempotencia)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(cuerpo)
                    .retrieve()
                    .body(Map.class);
        } catch (RestClientResponseException e) {
            log.error("Mercado Pago rechazó la preferencia ({}): {}", e.getStatusCode().value(), e.getResponseBodyAsString());
            if (e.getStatusCode().value() == 401) {
                throw new ReglaNegocioException("El Access Token de Mercado Pago no es válido. Revisá backend\\secretos.bat.");
            }
            throw new ReglaNegocioException("Mercado Pago no pudo iniciar el pago. Probá de nuevo en un momento.");
        } catch (RestClientException e) {
            log.error("No se pudo conectar con Mercado Pago", e);
            throw new ReglaNegocioException("No pudimos conectar con Mercado Pago. Probá de nuevo en un momento.");
        }
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> pago(String pagoId) {
        try {
            return http.get().uri("/v1/payments/{id}", pagoId)
                    .header("Authorization", "Bearer " + cfg.accessToken().trim())
                    .retrieve()
                    .body(Map.class);
        } catch (RestClientResponseException e) {
            log.warn("Mercado Pago no devolvió el pago {} ({}): {}", pagoId, e.getStatusCode().value(), e.getResponseBodyAsString());
            return null;
        } catch (RestClientException e) {
            log.warn("No se pudo consultar el pago {} en Mercado Pago: {}", pagoId, e.getMessage());
            return null;
        }
    }

    /** Pagos asociados a un pedido (external_reference), del más nuevo al más viejo. */
    @SuppressWarnings("unchecked")
    public List<Map<String, Object>> buscarPagos(String codigo) {
        try {
            Map<String, Object> r = http.get()
                    .uri("/v1/payments/search?external_reference={c}&sort=date_created&criteria=desc&limit=10", codigo)
                    .header("Authorization", "Bearer " + cfg.accessToken().trim())
                    .retrieve()
                    .body(Map.class);
            Object res = r == null ? null : r.get("results");
            return res instanceof List<?> l ? (List<Map<String, Object>>) l : List.of();
        } catch (RestClientException e) {
            log.warn("No se pudieron buscar los pagos del pedido {}: {}", codigo, e.getMessage());
            return List.of();
        }
    }
}
