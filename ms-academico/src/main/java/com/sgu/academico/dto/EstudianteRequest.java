package com.sgu.academico.dto;

import java.time.LocalDate;

public record EstudianteRequest(
        String matricula,
        String nombres,
        String apellidos,
        String correo,
        LocalDate fecha_nacimiento,
        Integer id_carrera,
        Integer id_recinto,
        String estado
) {
}