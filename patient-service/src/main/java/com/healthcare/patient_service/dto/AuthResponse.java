package com.healthcare.patient_service.dto;

public class AuthResponse {

    private String token;

    public AuthResponse(String token){
        this.token = token;
    }

    // Must be public: Jackson serializes via getters, a private one produced "{}"
    public String getToken(){return token;}

}
