package com.sgu.campus.repository;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class HorarioRepository {

    private final JdbcTemplate jdbcTemplate;

    public HorarioRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listar(Integer idRecinto) {
        return jdbcTemplate.queryForList("EXEC sp_Horarios_Listar ?", idRecinto);
    }
}