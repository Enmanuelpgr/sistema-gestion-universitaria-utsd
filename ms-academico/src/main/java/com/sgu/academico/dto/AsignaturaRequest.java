package com.sgu.academico.dto;

public record AsignaturaRequest(
        String codigo,
        String nombre,
        Integer creditos,
        Integer horas_semanales
) {
}