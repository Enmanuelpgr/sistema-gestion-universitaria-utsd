package com.sgu.academico.dto;

public record AnuncioRequest(
        String titulo,
        String contenido,
        String categoria,
        Integer id_recinto,
        Boolean activo
) {
}