package com.sgu.campus.dto;

import java.math.BigDecimal;

public record RecintoRequest(
        String nombre,
        String ciudad,
        String direccion,
        BigDecimal latitud,
        BigDecimal longitud,
        String telefono
) {
}