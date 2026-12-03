package com.sgu.academico.dto;

import java.math.BigDecimal;

public record CalificacionRequest(
        Integer id_estudiante,
        Integer id_asignatura,
        String periodo_academico,
        BigDecimal nota
) {
}