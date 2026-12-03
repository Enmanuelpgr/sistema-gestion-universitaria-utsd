package com.sgu.academico.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sgu.academico.dto.CalificacionRequest;

@Repository
public class CalificacionRepository {

    private final JdbcTemplate jdbcTemplate;

    public CalificacionRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listarTodas() {
        return jdbcTemplate.queryForList("EXEC sp_Calificaciones_ListarTodas");
    }

    public List<Map<String, Object>> listarPorMatricula(String matricula) {
        return jdbcTemplate.queryForList(
                "EXEC sp_Calificaciones_ListarPorMatricula ?",
                matricula
        );
    }

    public Map<String, Object> crear(CalificacionRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Calificaciones_Crear ?, ?, ?, ?",
                req.id_estudiante(),
                req.id_asignatura(),
                req.periodo_academico(),
                req.nota()
        );
    }

    public Map<String, Object> actualizar(Integer idCalificacion, BigDecimal nota) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Calificaciones_Actualizar ?, ?",
                idCalificacion,
                nota
        );
    }

    public Map<String, Object> eliminar(Integer idCalificacion) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Calificaciones_Eliminar ?",
                idCalificacion
        );
    }
}