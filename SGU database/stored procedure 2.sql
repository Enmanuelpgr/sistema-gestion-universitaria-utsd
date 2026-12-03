USE UniversidadDB;
GO

CREATE OR ALTER PROCEDURE sp_Carreras_Listar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id_carrera, nombre, facultad, creditos_totales
    FROM Carreras
    ORDER BY nombre;
END;
GO

CREATE OR ALTER PROCEDURE sp_Profesores_Listar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id_profesor, nombres, apellidos, correo, especialidad
    FROM Profesores
    ORDER BY apellidos, nombres;
END;
GO

CREATE OR ALTER PROCEDURE sp_Calificaciones_ListarTodas
AS
BEGIN
    SET NOCOUNT ON;
    SELECT cal.id_calificacion, cal.id_estudiante, e.matricula,
           CONCAT(e.nombres, ' ', e.apellidos) AS estudiante,
           cal.id_asignatura, a.codigo AS codigo_asignatura, a.nombre AS asignatura,
           cal.periodo_academico, cal.nota,
           CASE WHEN cal.nota >= 70 THEN 'APROBADA' ELSE 'REPROBADA' END AS condicion
    FROM Calificaciones cal
    INNER JOIN Estudiantes e ON cal.id_estudiante = e.id_estudiante
    INNER JOIN Asignaturas a ON cal.id_asignatura = a.id_asignatura
    ORDER BY cal.id_calificacion DESC;
END;
GO