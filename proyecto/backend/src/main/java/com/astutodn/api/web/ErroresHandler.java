package com.astutodn.api.web;

import com.astutodn.api.dto.Dtos.ErrorDto;
import com.astutodn.api.service.AuthService;
import com.astutodn.api.service.NoEncontradoException;
import com.astutodn.api.service.ReglaNegocioException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.util.LinkedHashMap;
import java.util.Map;

@RestControllerAdvice
public class ErroresHandler {
    private static final Logger log = LoggerFactory.getLogger(ErroresHandler.class);

    @ExceptionHandler(NoEncontradoException.class)
    ResponseEntity<ErrorDto> noEncontrado(NoEncontradoException e) {
        return error(HttpStatus.NOT_FOUND, e.getMessage(), null);
    }

    @ExceptionHandler(ReglaNegocioException.class)
    ResponseEntity<ErrorDto> regla(ReglaNegocioException e) {
        return error(HttpStatus.BAD_REQUEST, e.getMessage(), null);
    }

    @ExceptionHandler(AuthService.CredencialesInvalidasException.class)
    ResponseEntity<ErrorDto> credenciales(AuthService.CredencialesInvalidasException e) {
        return error(HttpStatus.UNAUTHORIZED, e.getMessage(), null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<ErrorDto> validacion(MethodArgumentNotValidException e) {
        Map<String, String> campos = new LinkedHashMap<>();
        e.getBindingResult().getFieldErrors().forEach(f -> campos.putIfAbsent(f.getField(), f.getDefaultMessage()));
        String primero = campos.values().stream().findFirst().orElse("Revisá los datos");
        return error(HttpStatus.BAD_REQUEST, primero, campos);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<ErrorDto> json(HttpMessageNotReadableException e) {
        return error(HttpStatus.BAD_REQUEST, "Los datos enviados no tienen el formato correcto", null);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ErrorDto> tamano(MaxUploadSizeExceededException e) {
        return error(HttpStatus.PAYLOAD_TOO_LARGE, "La foto es demasiado pesada (máximo 15 MB por archivo)", null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErrorDto> integridad(DataIntegrityViolationException e) {
        log.warn("Integridad de datos: {}", e.getMostSpecificCause().getMessage());
        return error(HttpStatus.CONFLICT, "Los datos chocan con otro registro (por ejemplo, un color repetido)", null);
    }

    /** Cualquier error no previsto: se registra completo en la consola del backend. */
    @ExceptionHandler(Exception.class)
    ResponseEntity<ErrorDto> inesperado(Exception e) {
        // Errores HTTP propios de Spring (404 de ruta, método no permitido…) conservan su código
        if (e instanceof org.springframework.web.ErrorResponse er) {
            return ResponseEntity.status(er.getStatusCode()).body(new ErrorDto(er.getBody().getDetail(), null));
        }
        log.error("Error inesperado", e);
        return error(HttpStatus.INTERNAL_SERVER_ERROR,
                "El servidor de la tienda tuvo un problema (" + e.getClass().getSimpleName() + "). Probá de nuevo en un momento.", null);
    }

    private ResponseEntity<ErrorDto> error(HttpStatus status, String mensaje, Map<String, String> campos) {
        return ResponseEntity.status(status).body(new ErrorDto(mensaje, campos));
    }
}
