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
import org.springframework.web.bind.annotation.RestController;

import com.sgu.academico.dto.CalificacionRequest;
import com.sgu.academico.repository.CalificacionRepository;

@RestController
@RequestMapping("/api/calificaciones")
public class CalificacionController {

    private final CalificacionRepository calificacionRepository;

    public CalificacionController(CalificacionRepository calificacionRepository) {
        this.calificacionRepository = calificacionRepository;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listarTodas() {
        return ResponseEntity.ok(calificacionRepository.listarTodas());
    }

    @GetMapping("/matricula/{matricula}")
    public ResponseEntity<List<Map<String, Object>>> listarPorMatricula(@PathVariable String matricula) {
        return ResponseEntity.ok(calificacionRepository.listarPorMatricula(matricula));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> crear(@RequestBody CalificacionRequest req) {
        Map<String, Object> resultado = calificacionRepository.crear(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(resultado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Integer id, @RequestBody CalificacionRequest req) {
        Map<String, Object> resultado = calificacionRepository.actualizar(id, req.nota());
        int filas = extraerFilasAfectadas(resultado);
        if (filas == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Calificación no encontrada con id: " + id));
        }
        return ResponseEntity.ok(resultado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Integer id) {
        Map<String, Object> resultado = calificacionRepository.eliminar(id);
        int filas = extraerFilasAfectadas(resultado);
        if (filas == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Calificación no encontrada con id: " + id));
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