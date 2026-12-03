package com.sgu.asistente.dto;

import java.util.List;

public record PreguntaResponse(
        String respuesta,
        List<String> fuentesConsultadas
) {
}