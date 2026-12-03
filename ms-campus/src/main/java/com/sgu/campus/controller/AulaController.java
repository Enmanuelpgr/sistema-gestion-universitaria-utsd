package com.sgu.campus.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.sgu.campus.dto.AulaRequest;
import com.sgu.campus.repository.AulaRepository;

@RestController
@RequestMapping("/api/aulas")
public class AulaController {

    private final AulaRepository aulaRepository;

    public AulaController(AulaRepository aulaRepository) {
        this.aulaRepository = aulaRepository;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listar(
            @RequestParam(required = false) Integer idRecinto) {
        return ResponseEntity.ok(aulaRepository.listar(idRecinto));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> crear(@RequestBody AulaRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(aulaRepository.crear(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Integer id, @RequestBody AulaRequest req) {
        Map<String, Object> resultado = aulaRepository.actualizar(id, req);
        if (extraerFilasAfectadas(resultado) == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Aula no encontrada con id: " + id));
        }
        return ResponseEntity.ok(resultado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Integer id) {
        Map<String, Object> resultado = aulaRepository.eliminar(id);
        if (extraerFilasAfectadas(resultado) == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Aula no encontrada con id: " + id));
        }
        return ResponseEntity.ok(resultado);
    }

    private int extraerFilasAfectadas(Map<String, Object> resultado) {
        return resultado.values().stream()
                .findFirst()
                .filter(Number.class::isInstance)
                .map(v -> ((Number) v).intValue())
                .orElse(0);
    }
}