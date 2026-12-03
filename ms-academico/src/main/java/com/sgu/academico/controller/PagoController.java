package com.sgu.academico.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.sgu.academico.repository.PagoRepository;

@RestController
@RequestMapping("/api/pagos")
public class PagoController {

    private final PagoRepository pagoRepository;

    public PagoController(PagoRepository pagoRepository) {
        this.pagoRepository = pagoRepository;
    }

    @GetMapping("/matricula/{matricula}")
    public ResponseEntity<List<Map<String, Object>>> listarPorMatricula(@PathVariable String matricula) {
        return ResponseEntity.ok(pagoRepository.listarPorMatricula(matricula));
    }
}