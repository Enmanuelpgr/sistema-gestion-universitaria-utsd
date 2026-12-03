package com.sgu.academico.controller;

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

import com.sgu.academico.dto.AnuncioRequest;
import com.sgu.academico.repository.AnuncioRepository;

@RestController
@RequestMapping("/api/anuncios")
public class AnuncioController {

    private final AnuncioRepository anuncioRepository;

    public AnuncioController(AnuncioRepository anuncioRepository) {
        this.anuncioRepository = anuncioRepository;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listar(
            @RequestParam(defaultValue = "true") boolean soloActivos) {
        return ResponseEntity.ok(anuncioRepository.listar(soloActivos));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> crear(@RequestBody AnuncioRequest req) {
        Map<String, Object> resultado = anuncioRepository.crear(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(resultado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Integer id, @RequestBody AnuncioRequest req) {
        Map<String, Object> resultado = anuncioRepository.actualizar(id, req);
        int filas = extraerFilasAfectadas(resultado);
        if (filas == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Anuncio no encontrado con id: " + id));
        }
        return ResponseEntity.ok(resultado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Integer id) {
        Map<String, Object> resultado = anuncioRepository.eliminar(id);
        int filas = extraerFilasAfectadas(resultado);
        if (filas == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Anuncio no encontrado con id: " + id));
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