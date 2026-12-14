package com.dlmpharmacy.api;

import org.springframework.http.HttpStatus;

/** HTTP error shared by Pharmacy and retained legacy API modules. */
public class AppApiException extends RuntimeException {
    public final HttpStatus status;
    public AppApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}
