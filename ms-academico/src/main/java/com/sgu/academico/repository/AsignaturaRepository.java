package com.sgu.academico.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sgu.academico.dto.AsignaturaRequest;

@Repository
public class AsignaturaRepository {

    private final JdbcTemplate jdbcTemplate;

    public AsignaturaRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listar() {
        return jdbcTemplate.queryForList("EXEC sp_Asignaturas_Listar");
    }

    public Map<String, Object> crear(AsignaturaRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Asignaturas_Crear ?, ?, ?, ?",
                req.codigo(),
                req.nombre(),
                req.creditos(),
                req.horas_semanales()
        );
    }

    public Map<String, Object> actualizar(Integer idAsignatura, AsignaturaRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Asignaturas_Actualizar ?, ?, ?, ?, ?",
                idAsignatura,
                req.codigo(),
                req.nombre(),
                req.creditos(),
                req.horas_semanales()
        );
    }

    public Map<String, Object> eliminar(Integer idAsignatura) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Asignaturas_Eliminar ?",
                idAsignatura
        );
    }
}