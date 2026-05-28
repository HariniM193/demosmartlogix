package com.cognizant.smartlogix.dto.request;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequestDTO {
    private String recipient;
    private String message;
    private String type; // e.g., EMAIL, SMS, PUSH
    private String subject;
}
