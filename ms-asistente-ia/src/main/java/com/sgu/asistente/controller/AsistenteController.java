package com.sgu.asistente.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sgu.asistente.dto.PreguntaRequest;
import com.sgu.asistente.dto.PreguntaResponse;
import com.sgu.asistente.service.AsistenteService;

@RestController
@RequestMapping("/api/asistente")
public class AsistenteController {

    private final AsistenteService asistenteService;

    public AsistenteController(AsistenteService asistenteService) {
        this.asistenteService = asistenteService;
    }

    @PostMapping("/preguntar")
    public ResponseEntity<PreguntaResponse> preguntar(@RequestBody PreguntaRequest request) {
        return ResponseEntity.ok(asistenteService.responder(request));
    }
}