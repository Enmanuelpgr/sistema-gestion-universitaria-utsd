package com.sgu.campus.dto;

import java.math.BigDecimal;

public record AulaRequest(
        Integer id_recinto,
        String codigo_aula,
        String edificio,
        Integer piso,
        Integer capacidad,
        BigDecimal latitud,
        BigDecimal longitud
) {
}