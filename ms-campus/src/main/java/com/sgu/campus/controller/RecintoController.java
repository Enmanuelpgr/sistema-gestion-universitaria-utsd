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
import org.springframework.web.bind.annotation.RestController;

import com.sgu.campus.dto.RecintoRequest;
import com.sgu.campus.repository.RecintoRepository;

@RestController
@RequestMapping("/api/recintos")
public class RecintoController {

    private final RecintoRepository recintoRepository;

    public RecintoController(RecintoRepository recintoRepository) {
        this.recintoRepository = recintoRepository;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listar() {
        return ResponseEntity.ok(recintoRepository.listar());
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> crear(@RequestBody RecintoRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(recintoRepository.crear(req));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Integer id, @RequestBody RecintoRequest req) {
        Map<String, Object> resultado = recintoRepository.actualizar(id, req);
        if (extraerFilasAfectadas(resultado) == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Recinto no encontrado con id: " + id));
        }
        return ResponseEntity.ok(resultado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Integer id) {
        Map<String, Object> resultado = recintoRepository.eliminar(id);
        if (extraerFilasAfectadas(resultado) == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Recinto no encontrado con id: " + id));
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
