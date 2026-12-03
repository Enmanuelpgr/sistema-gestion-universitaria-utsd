package com.sgu.academico.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sgu.academico.dto.AnuncioRequest;

@Repository
public class AnuncioRepository {

    private final JdbcTemplate jdbcTemplate;

    public AnuncioRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listar(boolean soloActivos) {
        return jdbcTemplate.queryForList(
                "EXEC sp_Anuncios_Listar ?",
                soloActivos ? 1 : 0
        );
    }

    public Map<String, Object> crear(AnuncioRequest req) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Anuncios_Crear ?, ?, ?, ?",
                req.titulo(),
                req.contenido(),
                req.categoria(),
                req.id_recinto()
        );
    }

    public Map<String, Object> actualizar(Integer idAnuncio, AnuncioRequest req) {
        boolean activo = req.activo() != null ? req.activo() : true;
        return jdbcTemplate.queryForMap(
                "EXEC sp_Anuncios_Actualizar ?, ?, ?, ?, ?, ?",
                idAnuncio,
                req.titulo(),
                req.contenido(),
                req.categoria(),
                req.id_recinto(),
                activo ? 1 : 0
        );
    }

    public Map<String, Object> eliminar(Integer idAnuncio) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Anuncios_Eliminar ?",
                idAnuncio
        );
    }
}