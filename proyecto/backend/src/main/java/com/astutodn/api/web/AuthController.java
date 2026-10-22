package com.astutodn.api.web;

import com.astutodn.api.dto.Dtos.LoginRequest;
import com.astutodn.api.dto.Dtos.LoginResponse;
import com.astutodn.api.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return auth.login(req);
    }

    @GetMapping("/me")
    public Map<String, String> yo(Authentication a) {
        return Map.of("email", a.getName());
    }
}
