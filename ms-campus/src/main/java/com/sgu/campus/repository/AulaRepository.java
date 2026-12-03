package com.sgu.campus.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sgu.campus.dto.AulaRequest;

@Repository
public class AulaRepository {

    private final JdbcTemplate jdbcTemplate;

    public AulaRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listar(Integer idRecinto) {
        return jdbcTemplate.queryForList("EXEC sp_Aulas_Listar ?", idRecinto);
    }

    public Map<String, Object> crear(AulaRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Aulas_Crear ?, ?, ?, ?, ?, ?, ?",
                req.id_recinto(),
                req.codigo_aula(),
                req.edificio(),
                req.piso(),
                req.capacidad(),
                req.latitud(),
                req.longitud()
        );
    }

    public Map<String, Object> actualizar(Integer idAula, AulaRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Aulas_Actualizar ?, ?, ?, ?, ?, ?, ?, ?",
                idAula,
                req.id_recinto(),
                req.codigo_aula(),
                req.edificio(),
                req.piso(),
                req.capacidad(),
                req.latitud(),
                req.longitud()
        );
    }

    public Map<String, Object> eliminar(Integer idAula) {
        return jdbcTemplate.queryForMap("EXEC sp_Aulas_Eliminar ?", idAula);
    }
}