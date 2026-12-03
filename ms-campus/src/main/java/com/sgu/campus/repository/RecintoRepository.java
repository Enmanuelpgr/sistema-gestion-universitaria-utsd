package com.sgu.campus.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sgu.campus.dto.RecintoRequest;

@Repository
public class RecintoRepository {

    private final JdbcTemplate jdbcTemplate;

    public RecintoRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listar() {
        return jdbcTemplate.queryForList("EXEC sp_Recintos_Listar");
    }

    public Map<String, Object> crear(RecintoRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Recintos_Crear ?, ?, ?, ?, ?, ?",
                req.nombre(),
                req.ciudad(),
                req.direccion(),
                req.latitud(),
                req.longitud(),
                req.telefono()
        );
    }

    public Map<String, Object> actualizar(Integer idRecinto, RecintoRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Recintos_Actualizar ?, ?, ?, ?, ?, ?, ?",
                idRecinto,
                req.nombre(),
                req.ciudad(),
                req.direccion(),
                req.latitud(),
                req.longitud(),
                req.telefono()
        );
    }

    public Map<String, Object> eliminar(Integer idRecinto) {
        return jdbcTemplate.queryForMap("EXEC sp_Recintos_Eliminar ?", idRecinto);
    }
}