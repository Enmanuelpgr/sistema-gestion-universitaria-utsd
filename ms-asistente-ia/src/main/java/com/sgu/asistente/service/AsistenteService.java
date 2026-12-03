package com.sgu.asistente.service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import com.sgu.asistente.dto.PreguntaRequest;
import com.sgu.asistente.dto.PreguntaResponse;

@Service
public class AsistenteService {

    private static final String GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

    private final RestClient restClient;
    private final String academicoUrl;
    private final String campusUrl;
    private final String groqApiKey;
    private final String groqModel;

    public AsistenteService(
            @Value("${sgu.academico.url}") String academicoUrl,
            @Value("${sgu.campus.url}") String campusUrl,
            @Value("${groq.api.key}") String groqApiKey,
            @Value("${groq.api.model}") String groqModel) {
        this.restClient = RestClient.create();
        this.academicoUrl = academicoUrl;
        this.campusUrl = campusUrl;
        this.groqApiKey = groqApiKey != null ? groqApiKey.trim() : "";
        this.groqModel = groqModel;
    }

    public PreguntaResponse responder(PreguntaRequest req) {
        if (req == null || req.pregunta() == null || req.pregunta().isBlank()) {
            throw new IllegalArgumentException("La pregunta no puede estar vacía.");
        }

        List<String> fuentes = new ArrayList<>();
        StringBuilder contexto = new StringBuilder();

        agregarFuente(contexto, fuentes, "ANUNCIOS ACTIVOS",
                academicoUrl + "/api/anuncios?soloActivos=true", "ms-academico:/api/anuncios");
        agregarFuente(contexto, fuentes, "PROCESOS INSTITUCIONALES",
                academicoUrl + "/api/procesos?soloActivos=true", "ms-academico:/api/procesos");
        agregarFuente(contexto, fuentes, "CARRERAS",
                academicoUrl + "/api/carreras", "ms-academico:/api/carreras");
        agregarFuente(contexto, fuentes, "ASIGNATURAS",
                academicoUrl + "/api/asignaturas", "ms-academico:/api/asignaturas");
        agregarFuente(contexto, fuentes, "RECINTOS",
                campusUrl + "/api/recintos", "ms-campus:/api/recintos");
        agregarFuente(contexto, fuentes, "AULAS",
                campusUrl + "/api/aulas", "ms-campus:/api/aulas");
        agregarFuente(contexto, fuentes, "HORARIOS",
                campusUrl + "/api/horarios", "ms-campus:/api/horarios");

        if (req.matricula() != null && !req.matricula().isBlank()) {
            String mat = req.matricula().trim();
            agregarFuente(contexto, fuentes, "PERFIL DEL ESTUDIANTE (" + mat + ")",
                    academicoUrl + "/api/estudiantes/matricula/" + mat,
                    "ms-academico:/api/estudiantes/matricula/" + mat);
            agregarFuente(contexto, fuentes, "CALIFICACIONES DEL ESTUDIANTE (" + mat + ")",
                    academicoUrl + "/api/calificaciones/matricula/" + mat,
                    "ms-academico:/api/calificaciones/matricula/" + mat);
            agregarFuente(contexto, fuentes, "PAGOS DEL ESTUDIANTE (" + mat + ")",
                    academicoUrl + "/api/pagos/matricula/" + mat,
                    "ms-academico:/api/pagos/matricula/" + mat);
        }

        String systemPrompt = """
                Eres el Asistente Institucional IA de la Universidad Tecnológica de Santo Domingo (UTSD).
                Responde en español de forma clara, amable y concisa usando EXCLUSIVAMENTE los datos reales proporcionados.
                Si el usuario pregunta por sus notas, pagos o perfil personal y no proporcionó matrícula (o no aparece registrada), indícalo amablemente.
                No inventes fechas, notas, montos ni aulas que no estén en los datos.
                """;

        String userPrompt = """
                === DATOS REALES DE LOS MICROSERVICIOS ===
                %s
                === PREGUNTA DEL ESTUDIANTE ===
                %s
                """.formatted(contexto.toString(), req.pregunta().trim());

        String[] resultado = llamarGroqConRespaldo(systemPrompt, userPrompt);
        fuentes.add("groq:" + resultado[1]);
        return new PreguntaResponse(resultado[0], fuentes);
    }

    private void agregarFuente(StringBuilder contexto, List<String> fuentes, String titulo, String url, String etiqueta) {
        try {
            String json = restClient.get().uri(url).retrieve().body(String.class);
            contexto.append("\n[").append(titulo).append("]\n").append(json).append("\n");
            fuentes.add(etiqueta);
        } catch (Exception ex) {
            contexto.append("\n[").append(titulo).append("]\n(No disponible o sin registros)\n");
        }
    }

    private String[] llamarGroqConRespaldo(String systemPrompt, String userPrompt) {
        Set<String> modelos = new LinkedHashSet<>();
        modelos.add(groqModel);
        modelos.add("openai/gpt-oss-20b");

        RestClientException ultimoError = null;

        for (String modelo : modelos) {
            Map<String, Object> body = Map.of(
                    "model", modelo,
                    "temperature", 0.2,
                    "messages", List.of(
                            Map.of("role", "system", "content", systemPrompt),
                            Map.of("role", "user", "content", userPrompt)
                    )
            );

            try {
                Map<?, ?> response = restClient.post()
                        .uri(GROQ_URL)
                        .header("Authorization", "Bearer " + groqApiKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body(body)
                        .retrieve()
                        .body(Map.class);
                return new String[]{ extraerTextoGroq(response), modelo };
            } catch (RestClientException ex) {
                ultimoError = ex;
            }
        }
        throw ultimoError != null ? ultimoError : new RestClientException("No se pudo obtener respuesta de Groq API.");
    }

    private String extraerTextoGroq(Map<?, ?> response) {
        if (response == null) {
            return "No se recibió respuesta del modelo IA.";
        }
        if (response.get("choices") instanceof List<?> choices && !choices.isEmpty()
                && choices.get(0) instanceof Map<?, ?> choice
                && choice.get("message") instanceof Map<?, ?> message
                && message.get("content") != null) {
            return message.get("content").toString();
        }
        return "El asistente IA no devolvió contenido de texto.";
    }
}