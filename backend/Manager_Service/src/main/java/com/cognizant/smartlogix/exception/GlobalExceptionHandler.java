package com.cognizant.smartlogix.exception;

import com.cognizant.smartlogix.exception.manager.InvalidOrderException;
import com.cognizant.smartlogix.exception.manager.OutOfServiceZoneException;
import com.cognizant.smartlogix.exception.manager.CapacityExceededException;
import com.cognizant.smartlogix.exception.manager.DuplicateOrderException;
import jakarta.validation.ConstraintViolationException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;



//@RestControllerAdvice  uses Aspect Oriented Programming
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    private ResponseEntity<ErrorResponse> buildResponse(HttpStatus status, String error, String message, HttpServletRequest request) {
        ErrorResponse response = ErrorResponse.builder()
                .timestamp(LocalDateTime.now())
                .status(status.value())
                .error(error)
                .message(message)
                .path(request.getRequestURI())
                .build();
        return new ResponseEntity<>(response, status);
    }


    @ExceptionHandler(InvalidOrderException.class)
    public ResponseEntity<ErrorResponse> handleInvalidOrder(
            InvalidOrderException ex, HttpServletRequest request) {
        log.warn("Validation error: {}", ex.getMessage());
        return buildResponse(HttpStatus.BAD_REQUEST, "INVALID_REQUEST", ex.getMessage(), request);
    }

    /**
     * 422 – delivery address is outside all active ServiceZones.
     * Frontend should display the out-of-zone badge and disable Submit.
     */
    @ExceptionHandler(OutOfServiceZoneException.class)
    public ResponseEntity<ErrorResponse> handleOutOfZone(
            OutOfServiceZoneException ex, HttpServletRequest request) {
        log.warn("Out-of-zone ingestion attempt: {}", ex.getMessage());
        return buildResponse(HttpStatus.UNPROCESSABLE_ENTITY, "OUT_OF_SERVICE_ZONE", ex.getMessage(), request);
    }

    /**
     * 422 – zone is at or above its slot capacity for the requested delivery window.
     */
    @ExceptionHandler(CapacityExceededException.class)
    public ResponseEntity<ErrorResponse> handleCapacityExceeded(
            CapacityExceededException ex, HttpServletRequest request) {
        log.warn("Capacity exceeded: {}", ex.getMessage());
        return buildResponse(HttpStatus.UNPROCESSABLE_ENTITY, "CAPACITY_EXCEEDED", ex.getMessage(), request);
    }

    /**
     * 409 – idempotency violation: an order with the same Order ID already exists.
     */
    @ExceptionHandler(DuplicateOrderException.class)
    public ResponseEntity<ErrorResponse> handleDuplicate(
            DuplicateOrderException ex, HttpServletRequest request) {
        log.warn("Duplicate order rejected: {}", ex.getMessage());
        return buildResponse(HttpStatus.CONFLICT, "DUPLICATE_ORDER", ex.getMessage(), request);
    }

    /**
     * 409 – workflow state violation (e.g. trying to approve an already-rejected order).
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ErrorResponse> handleIllegalState(
            IllegalStateException ex, HttpServletRequest request) {
        log.warn("State transition error: {}", ex.getMessage());
        return buildResponse(HttpStatus.CONFLICT, "INVALID_STATE_TRANSITION", ex.getMessage(), request);
    }

    /**
     * 400 – invalid argument (e.g. unrecognised decision value).
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(
            IllegalArgumentException ex, HttpServletRequest request) {
        log.warn("Illegal argument: {}", ex.getMessage());
        return buildResponse(HttpStatus.BAD_REQUEST, "INVALID_ARGUMENT", ex.getMessage(), request);
    }

}