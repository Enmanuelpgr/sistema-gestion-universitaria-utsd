package com.sgu.academico.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sgu.academico.dto.ProcesoRequest;

@Repository
public class ProcesoRepository {

    private final JdbcTemplate jdbcTemplate;

    public ProcesoRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listar(boolean soloActivos) {
        return jdbcTemplate.queryForList(
                "EXEC sp_Procesos_Listar ?",
                soloActivos ? 1 : 0
        );
    }

    public Map<String, Object> crear(ProcesoRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Procesos_Crear ?, ?, ?, ?, ?, ?",
                req.nombre(),
                req.categoria(),
                req.descripcion(),
                req.requisitos(),
                req.pasos(),
                req.fecha_limite()
        );
    }

    public Map<String, Object> actualizar(Integer idProceso, ProcesoRequest req) {
        boolean activo = req.activo() != null ? req.activo() : true;
        return jdbcTemplate.queryForMap(
                "EXEC sp_Procesos_Actualizar ?, ?, ?, ?, ?, ?, ?, ?",
                idProceso,
                req.nombre(),
                req.categoria(),
                req.descripcion(),
                req.requisitos(),
                req.pasos(),
                req.fecha_limite(),
                activo ? 1 : 0
        );
    }

    public Map<String, Object> eliminar(Integer idProceso) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Procesos_Eliminar ?",
                idProceso
        );
    }
}