package com.sgu.academico.dto;

public record ProcesoRequest(
        String nombre,
        String categoria,
        String descripcion,
        String requisitos,
        String pasos,
        String fecha_limite,
        Boolean activo
) {
}