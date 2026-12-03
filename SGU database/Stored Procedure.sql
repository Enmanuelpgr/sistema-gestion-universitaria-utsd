USE UniversidadDB;
GO

-- =========================================================
-- CRUD ESTUDIANTES (Microservicio Académico :8081)
-- =========================================================
CREATE OR ALTER PROCEDURE sp_Estudiantes_Listar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT e.id_estudiante, e.matricula, e.nombres, e.apellidos, e.correo,
           e.fecha_nacimiento, e.estado,
           c.id_carrera, c.nombre AS carrera,
           r.id_recinto, r.nombre AS recinto
    FROM Estudiantes e
    INNER JOIN Carreras c ON e.id_carrera = c.id_carrera
    INNER JOIN Recintos r ON e.id_recinto = r.id_recinto
    ORDER BY e.id_estudiante DESC;
END;
GO

CREATE OR ALTER PROCEDURE sp_Estudiantes_ObtenerPorMatricula
    @matricula VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT e.id_estudiante, e.matricula, e.nombres, e.apellidos, e.correo,
           e.fecha_nacimiento, e.estado,
           c.id_carrera, c.nombre AS carrera,
           r.id_recinto, r.nombre AS recinto
    FROM Estudiantes e
    INNER JOIN Carreras c ON e.id_carrera = c.id_carrera
    INNER JOIN Recintos r ON e.id_recinto = r.id_recinto
    WHERE e.matricula = @matricula;
END;
GO

CREATE OR ALTER PROCEDURE sp_Estudiantes_Crear
    @matricula VARCHAR(20),
    @nombres VARCHAR(60),
    @apellidos VARCHAR(60),
    @correo VARCHAR(120),
    @fecha_nacimiento DATE,
    @id_carrera INT,
    @id_recinto INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Estudiantes (matricula, nombres, apellidos, correo, fecha_nacimiento, id_carrera, id_recinto)
    VALUES (@matricula, @nombres, @apellidos, @correo, @fecha_nacimiento, @id_carrera, @id_recinto);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_estudiante;
END;
GO

CREATE OR ALTER PROCEDURE sp_Estudiantes_Actualizar
    @id_estudiante INT,
    @nombres VARCHAR(60),
    @apellidos VARCHAR(60),
    @correo VARCHAR(120),
    @id_carrera INT,
    @id_recinto INT,
    @estado VARCHAR(10)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Estudiantes
    SET nombres = @nombres,
        apellidos = @apellidos,
        correo = @correo,
        id_carrera = @id_carrera,
        id_recinto = @id_recinto,
        estado = @estado
    WHERE id_estudiante = @id_estudiante;

    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Estudiantes_Eliminar
    @id_estudiante INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Estudiantes SET estado = 'INACTIVO' WHERE id_estudiante = @id_estudiante;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

-- =========================================================
-- CRUD ASIGNATURAS (Microservicio Académico :8081)
-- =========================================================
CREATE OR ALTER PROCEDURE sp_Asignaturas_Listar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id_asignatura, codigo, nombre, creditos, horas_semanales
    FROM Asignaturas
    ORDER BY codigo;
END;
GO

CREATE OR ALTER PROCEDURE sp_Asignaturas_Crear
    @codigo VARCHAR(15),
    @nombre VARCHAR(80),
    @creditos INT,
    @horas_semanales INT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Asignaturas (codigo, nombre, creditos, horas_semanales)
    VALUES (@codigo, @nombre, @creditos, @horas_semanales);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_asignatura;
END;
GO

CREATE OR ALTER PROCEDURE sp_Asignaturas_Actualizar
    @id_asignatura INT,
    @codigo VARCHAR(15),
    @nombre VARCHAR(80),
    @creditos INT,
    @horas_semanales INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Asignaturas
    SET codigo = @codigo,
        nombre = @nombre,
        creditos = @creditos,
        horas_semanales = @horas_semanales
    WHERE id_asignatura = @id_asignatura;

    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Asignaturas_Eliminar
    @id_asignatura INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM Asignaturas WHERE id_asignatura = @id_asignatura;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

-- =========================================================
-- CRUD CALIFICACIONES Y CONSULTA PAGOS (:8081 y :8083 IA)
-- =========================================================
CREATE OR ALTER PROCEDURE sp_Calificaciones_ListarPorMatricula
    @matricula VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT cal.id_calificacion, e.matricula,
           CONCAT(e.nombres, ' ', e.apellidos) AS estudiante,
           a.codigo AS codigo_asignatura, a.nombre AS asignatura,
           cal.periodo_academico, cal.nota,
           CASE WHEN cal.nota >= 70 THEN 'APROBADA' ELSE 'REPROBADA' END AS condicion
    FROM Calificaciones cal
    INNER JOIN Estudiantes e ON cal.id_estudiante = e.id_estudiante
    INNER JOIN Asignaturas a ON cal.id_asignatura = a.id_asignatura
    WHERE e.matricula = @matricula
    ORDER BY cal.periodo_academico DESC, a.codigo;
END;
GO

CREATE OR ALTER PROCEDURE sp_Calificaciones_Crear
    @id_estudiante INT,
    @id_asignatura INT,
    @periodo_academico VARCHAR(15),
    @nota DECIMAL(5,2)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Calificaciones (id_estudiante, id_asignatura, periodo_academico, nota)
    VALUES (@id_estudiante, @id_asignatura, @periodo_academico, @nota);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_calificacion;
END;
GO

CREATE OR ALTER PROCEDURE sp_Calificaciones_Actualizar
    @id_calificacion INT,
    @nota DECIMAL(5,2)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Calificaciones SET nota = @nota WHERE id_calificacion = @id_calificacion;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Calificaciones_Eliminar
    @id_calificacion INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM Calificaciones WHERE id_calificacion = @id_calificacion;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Pagos_ListarPorMatricula
    @matricula VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    SELECT p.id_pago, e.matricula, p.fecha, p.monto, p.concepto, p.metodo, p.estado
    FROM Pagos p
    INNER JOIN Estudiantes e ON p.id_estudiante = e.id_estudiante
    WHERE e.matricula = @matricula
    ORDER BY p.fecha DESC;
END;
GO

-- =========================================================
-- CRUD RECINTOS Y AULAS CON GEOLOCALIZACIÓN (:8082)
-- =========================================================
CREATE OR ALTER PROCEDURE sp_Recintos_Listar
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id_recinto, nombre, ciudad, direccion, latitud, longitud, telefono
    FROM Recintos
    ORDER BY nombre;
END;
GO

CREATE OR ALTER PROCEDURE sp_Recintos_Crear
    @nombre VARCHAR(80),
    @ciudad VARCHAR(60),
    @direccion VARCHAR(180),
    @latitud DECIMAL(9,6),
    @longitud DECIMAL(9,6),
    @telefono VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Recintos (nombre, ciudad, direccion, latitud, longitud, telefono)
    VALUES (@nombre, @ciudad, @direccion, @latitud, @longitud, @telefono);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_recinto;
END;
GO

CREATE OR ALTER PROCEDURE sp_Recintos_Actualizar
    @id_recinto INT,
    @nombre VARCHAR(80),
    @ciudad VARCHAR(60),
    @direccion VARCHAR(180),
    @latitud DECIMAL(9,6),
    @longitud DECIMAL(9,6),
    @telefono VARCHAR(20)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Recintos
    SET nombre = @nombre, ciudad = @ciudad, direccion = @direccion,
        latitud = @latitud, longitud = @longitud, telefono = @telefono
    WHERE id_recinto = @id_recinto;

    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Recintos_Eliminar
    @id_recinto INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM Recintos WHERE id_recinto = @id_recinto;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Aulas_Listar
    @id_recinto INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT au.id_aula, au.codigo_aula, au.edificio, au.piso, au.capacidad,
           au.latitud, au.longitud,
           r.id_recinto, r.nombre AS recinto, r.ciudad
    FROM Aulas au
    INNER JOIN Recintos r ON au.id_recinto = r.id_recinto
    WHERE (@id_recinto IS NULL OR au.id_recinto = @id_recinto)
    ORDER BY r.nombre, au.codigo_aula;
END;
GO

CREATE OR ALTER PROCEDURE sp_Aulas_Crear
    @id_recinto INT,
    @codigo_aula VARCHAR(20),
    @edificio VARCHAR(60),
    @piso INT,
    @capacidad INT,
    @latitud DECIMAL(9,6),
    @longitud DECIMAL(9,6)
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Aulas (id_recinto, codigo_aula, edificio, piso, capacidad, latitud, longitud)
    VALUES (@id_recinto, @codigo_aula, @edificio, @piso, @capacidad, @latitud, @longitud);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_aula;
END;
GO

CREATE OR ALTER PROCEDURE sp_Aulas_Actualizar
    @id_aula INT,
    @id_recinto INT,
    @codigo_aula VARCHAR(20),
    @edificio VARCHAR(60),
    @piso INT,
    @capacidad INT,
    @latitud DECIMAL(9,6),
    @longitud DECIMAL(9,6)
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Aulas
    SET id_recinto = @id_recinto, codigo_aula = @codigo_aula,
        edificio = @edificio, piso = @piso, capacidad = @capacidad,
        latitud = @latitud, longitud = @longitud
    WHERE id_aula = @id_aula;

    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Aulas_Eliminar
    @id_aula INT
AS
BEGIN
    SET NOCOUNT ON;
    DELETE FROM Aulas WHERE id_aula = @id_aula;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Horarios_Listar
    @id_recinto INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT h.id_horario, h.periodo_academico, h.dia, h.hora_inicio, h.hora_fin, h.cupo,
           a.codigo AS codigo_asignatura, a.nombre AS asignatura,
           CONCAT(p.nombres, ' ', p.apellidos) AS profesor,
           au.codigo_aula, au.edificio, au.latitud, au.longitud,
           r.nombre AS recinto, r.ciudad
    FROM Horarios h
    INNER JOIN Asignaturas a ON h.id_asignatura = a.id_asignatura
    INNER JOIN Profesores p ON h.id_profesor = p.id_profesor
    INNER JOIN Aulas au ON h.id_aula = au.id_aula
    INNER JOIN Recintos r ON au.id_recinto = r.id_recinto
    WHERE (@id_recinto IS NULL OR r.id_recinto = @id_recinto)
    ORDER BY h.dia, h.hora_inicio;
END;
GO

-- =========================================================
-- CRUD ANUNCIOS Y PROCESOS INSTITUCIONALES (:8081 y :8083 IA)
-- =========================================================
CREATE OR ALTER PROCEDURE sp_Anuncios_Listar
    @solo_activos BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SELECT an.id_anuncio, an.titulo, an.contenido, an.categoria,
           an.fecha_publicacion, an.activo,
           ISNULL(r.nombre, 'Todos los recintos') AS alcance_recinto
    FROM Anuncios an
    LEFT JOIN Recintos r ON an.id_recinto = r.id_recinto
    WHERE (@solo_activos = 0 OR an.activo = 1)
    ORDER BY an.fecha_publicacion DESC;
END;
GO

CREATE OR ALTER PROCEDURE sp_Anuncios_Crear
    @titulo VARCHAR(120),
    @contenido VARCHAR(1000),
    @categoria VARCHAR(40),
    @id_recinto INT = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO Anuncios (titulo, contenido, categoria, id_recinto)
    VALUES (@titulo, @contenido, @categoria, @id_recinto);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_anuncio;
END;
GO

CREATE OR ALTER PROCEDURE sp_Anuncios_Actualizar
    @id_anuncio INT,
    @titulo VARCHAR(120),
    @contenido VARCHAR(1000),
    @categoria VARCHAR(40),
    @id_recinto INT = NULL,
    @activo BIT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Anuncios
    SET titulo = @titulo, contenido = @contenido,
        categoria = @categoria, id_recinto = @id_recinto, activo = @activo
    WHERE id_anuncio = @id_anuncio;

    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Anuncios_Eliminar
    @id_anuncio INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE Anuncios SET activo = 0 WHERE id_anuncio = @id_anuncio;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Procesos_Listar
    @solo_activos BIT = 1
AS
BEGIN
    SET NOCOUNT ON;
    SELECT id_proceso, nombre, categoria, descripcion, requisitos, pasos, fecha_limite, activo
    FROM ProcesosInstitucionales
    WHERE (@solo_activos = 0 OR activo = 1)
    ORDER BY categoria, nombre;
END;
GO

CREATE OR ALTER PROCEDURE sp_Procesos_Crear
    @nombre VARCHAR(100),
    @categoria VARCHAR(40),
    @descripcion VARCHAR(500),
    @requisitos VARCHAR(500),
    @pasos VARCHAR(1000),
    @fecha_limite VARCHAR(80) = NULL
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO ProcesosInstitucionales (nombre, categoria, descripcion, requisitos, pasos, fecha_limite)
    VALUES (@nombre, @categoria, @descripcion, @requisitos, @pasos, @fecha_limite);

    SELECT CAST(SCOPE_IDENTITY() AS INT) AS id_proceso;
END;
GO

CREATE OR ALTER PROCEDURE sp_Procesos_Actualizar
    @id_proceso INT,
    @nombre VARCHAR(100),
    @categoria VARCHAR(40),
    @descripcion VARCHAR(500),
    @requisitos VARCHAR(500),
    @pasos VARCHAR(1000),
    @fecha_limite VARCHAR(80) = NULL,
    @activo BIT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE ProcesosInstitucionales
    SET nombre = @nombre, categoria = @categoria, descripcion = @descripcion,
        requisitos = @requisitos, pasos = @pasos, fecha_limite = @fecha_limite, activo = @activo
    WHERE id_proceso = @id_proceso;

    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO

CREATE OR ALTER PROCEDURE sp_Procesos_Eliminar
    @id_proceso INT
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE ProcesosInstitucionales SET activo = 0 WHERE id_proceso = @id_proceso;
    SELECT @@ROWCOUNT AS filas_afectadas;
END;
GO