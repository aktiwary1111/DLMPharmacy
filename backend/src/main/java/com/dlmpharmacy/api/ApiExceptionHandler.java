package com.dlmpharmacy.api;

import java.time.OffsetDateTime;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataAccessException;


@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(AppApiException.class)
    public ResponseEntity<Map<String,Object>> appApi(AppApiException ex) {
        int status = ex.status.value();
        return ResponseEntity.status(ex.status).body(Map.of(
            "timestamp", OffsetDateTime.now(),
            "status", status,
            "error", ex.status.getReasonPhrase(),
            "message", ex.getMessage()
        ));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String,Object>> responseStatus(ResponseStatusException ex) {
        HttpStatus status = HttpStatus.valueOf(ex.getStatusCode().value());
        String message = ex.getReason()==null || ex.getReason().isBlank() ? status.getReasonPhrase() : ex.getReason();
        return ResponseEntity.status(ex.getStatusCode()).body(Map.of(
            "timestamp", OffsetDateTime.now(),
            "status", ex.getStatusCode().value(),
            "error", status.getReasonPhrase(),
            "message", message,
            "detail", message
        ));
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String,Object>> dataAccess(DataAccessException ex) {
        String message = ex.getMostSpecificCause()==null ? ex.getMessage() : ex.getMostSpecificCause().getMessage();
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
            "timestamp", OffsetDateTime.now(),
            "status", 500,
            "error", "Internal Server Error",
            "message", message == null ? "Database operation failed" : message
        ));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String,Object> badRequest(IllegalArgumentException ex) {
        return Map.of("timestamp", OffsetDateTime.now(), "status", 400, "error", "BAD_REQUEST", "message", ex.getMessage());
    }
}
