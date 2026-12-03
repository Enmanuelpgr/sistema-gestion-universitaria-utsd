package com.sgu.academico.repository;

import java.sql.Date;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.sgu.academico.dto.EstudianteRequest;

@Repository
public class EstudianteRepository {

    private final JdbcTemplate jdbcTemplate;

    public EstudianteRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public List<Map<String, Object>> listar() {
        return jdbcTemplate.queryForList("EXEC sp_Estudiantes_Listar");
    }

    public Optional<Map<String, Object>> obtenerPorMatricula(String matricula) {
        List<Map<String, Object>> resultado = jdbcTemplate.queryForList(
                "EXEC sp_Estudiantes_ObtenerPorMatricula ?",
                matricula
        );
        return resultado.isEmpty() ? Optional.empty() : Optional.of(resultado.get(0));
    }

    public Map<String, Object> crear(EstudianteRequest req) {
        Date fechaNac = req.fecha_nacimiento() != null ? Date.valueOf(req.fecha_nacimiento()) : null;
        return jdbcTemplate.queryForMap(
                "EXEC sp_Estudiantes_Crear ?, ?, ?, ?, ?, ?, ?",
                req.matricula(),
                req.nombres(),
                req.apellidos(),
                req.correo(),
                fechaNac,
                req.id_carrera(),
                req.id_recinto()
        );
    }

    public Map<String, Object> actualizar(Integer idEstudiante, EstudianteRequest req) {
        String estado = req.estado() != null ? req.estado() : "ACTIVO";
        return jdbcTemplate.queryForMap(
                "EXEC sp_Estudiantes_Actualizar ?, ?, ?, ?, ?, ?, ?",
                idEstudiante,
                req.nombres(),
                req.apellidos(),
                req.correo(),
                req.id_carrera(),
                req.id_recinto(),
                estado
        );
    }

    public Map<String, Object> eliminar(Integer idEstudiante) {
        return jdbcTemplate.queryForMap(
                "EXEC sp_Estudiantes_Eliminar ?",
                idEstudiante
        );
    }
}