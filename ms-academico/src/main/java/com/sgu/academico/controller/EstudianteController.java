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

import com.sgu.academico.dto.EstudianteRequest;
import com.sgu.academico.repository.EstudianteRepository;

@RestController
@RequestMapping("/api/estudiantes")
public class EstudianteController {

    private final EstudianteRepository estudianteRepository;

    public EstudianteController(EstudianteRepository estudianteRepository) {
        this.estudianteRepository = estudianteRepository;
    }

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> listar() {
        return ResponseEntity.ok(estudianteRepository.listar());
    }

    @GetMapping("/matricula/{matricula}")
    public ResponseEntity<?> obtenerPorMatricula(@PathVariable String matricula) {
        return estudianteRepository.obtenerPorMatricula(matricula)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(Map.of("mensaje", "Estudiante no encontrado con matrícula: " + matricula)));
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> crear(@RequestBody EstudianteRequest req) {
        Map<String, Object> resultado = estudianteRepository.crear(req);
        return ResponseEntity.status(HttpStatus.CREATED).body(resultado);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> actualizar(@PathVariable Integer id, @RequestBody EstudianteRequest req) {
        Map<String, Object> resultado = estudianteRepository.actualizar(id, req);
        int filas = extraerFilasAfectadas(resultado);
        if (filas == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Estudiante no encontrado con id: " + id));
        }
        return ResponseEntity.ok(resultado);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Integer id) {
        Map<String, Object> resultado = estudianteRepository.eliminar(id);
        int filas = extraerFilasAfectadas(resultado);
        if (filas == 0) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("mensaje", "Estudiante no encontrado con id: " + id));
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