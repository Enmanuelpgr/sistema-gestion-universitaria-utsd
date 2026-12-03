CREATE DATABASE UniversidadDB;
GO
USE UniversidadDB;
GO

-- =========================================================
-- 1. MÓDULO DE CAMPUS Y GEOLOCALIZACIÓN (Microservicio :8082)
-- =========================================================
CREATE TABLE Recintos (
    id_recinto INT IDENTITY(1,1) PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    ciudad VARCHAR(60) NOT NULL,
    direccion VARCHAR(180) NOT NULL,
    latitud DECIMAL(9,6) NOT NULL,
    longitud DECIMAL(9,6) NOT NULL,
    telefono VARCHAR(20)
);

CREATE TABLE Aulas (
    id_aula INT IDENTITY(1,1) PRIMARY KEY,
    id_recinto INT NOT NULL,
    codigo_aula VARCHAR(20) NOT NULL,
    edificio VARCHAR(60) NOT NULL,
    piso INT NOT NULL CHECK (piso >= 1),
    capacidad INT NOT NULL CHECK (capacidad > 0),
    latitud DECIMAL(9,6) NOT NULL,
    longitud DECIMAL(9,6) NOT NULL,
    UNIQUE (id_recinto, codigo_aula),
    FOREIGN KEY (id_recinto) REFERENCES Recintos(id_recinto)
);

-- =========================================================
-- 2. MÓDULO ACADÉMICO Y FINANCIERO (Microservicio :8081)
-- =========================================================
CREATE TABLE Carreras (
    id_carrera INT IDENTITY(1,1) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    facultad VARCHAR(80) NOT NULL,
    creditos_totales INT NOT NULL CHECK (creditos_totales > 0)
);

CREATE TABLE Profesores (
    id_profesor INT IDENTITY(1,1) PRIMARY KEY,
    nombres VARCHAR(60) NOT NULL,
    apellidos VARCHAR(60) NOT NULL,
    correo VARCHAR(120) NOT NULL UNIQUE,
    especialidad VARCHAR(80) NOT NULL
);

CREATE TABLE Asignaturas (
    id_asignatura INT IDENTITY(1,1) PRIMARY KEY,
    codigo VARCHAR(15) NOT NULL UNIQUE,
    nombre VARCHAR(80) NOT NULL,
    creditos INT NOT NULL CHECK (creditos > 0),
    horas_semanales INT NOT NULL CHECK (horas_semanales > 0)
);

CREATE TABLE Estudiantes (
    id_estudiante INT IDENTITY(1,1) PRIMARY KEY,
    matricula VARCHAR(20) NOT NULL UNIQUE,
    nombres VARCHAR(60) NOT NULL,
    apellidos VARCHAR(60) NOT NULL,
    correo VARCHAR(120) NOT NULL UNIQUE,
    fecha_nacimiento DATE NOT NULL,
    id_carrera INT NOT NULL,
    id_recinto INT NOT NULL,
    estado VARCHAR(10) NOT NULL DEFAULT 'ACTIVO' CHECK (estado IN ('ACTIVO', 'INACTIVO')),
    FOREIGN KEY (id_carrera) REFERENCES Carreras(id_carrera),
    FOREIGN KEY (id_recinto) REFERENCES Recintos(id_recinto)
);

CREATE TABLE Horarios (
    id_horario INT IDENTITY(1,1) PRIMARY KEY,
    id_asignatura INT NOT NULL,
    id_profesor INT NOT NULL,
    id_aula INT NOT NULL,
    periodo_academico VARCHAR(15) NOT NULL,
    dia VARCHAR(10) NOT NULL CHECK (dia IN ('LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO')),
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    cupo INT NOT NULL CHECK (cupo > 0),
    CHECK (hora_fin > hora_inicio),
    FOREIGN KEY (id_asignatura) REFERENCES Asignaturas(id_asignatura),
    FOREIGN KEY (id_profesor) REFERENCES Profesores(id_profesor),
    FOREIGN KEY (id_aula) REFERENCES Aulas(id_aula)
);

CREATE TABLE Calificaciones (
    id_calificacion INT IDENTITY(1,1) PRIMARY KEY,
    id_estudiante INT NOT NULL,
    id_asignatura INT NOT NULL,
    periodo_academico VARCHAR(15) NOT NULL,
    nota DECIMAL(5,2) NOT NULL CHECK (nota BETWEEN 0 AND 100),
    UNIQUE (id_estudiante, id_asignatura, periodo_academico),
    FOREIGN KEY (id_estudiante) REFERENCES Estudiantes(id_estudiante),
    FOREIGN KEY (id_asignatura) REFERENCES Asignaturas(id_asignatura)
);

CREATE TABLE Pagos (
    id_pago INT IDENTITY(1,1) PRIMARY KEY,
    id_estudiante INT NOT NULL,
    fecha DATE NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    monto DECIMAL(10,2) NOT NULL CHECK (monto > 0),
    concepto VARCHAR(100) NOT NULL,
    metodo VARCHAR(15) NOT NULL CHECK (metodo IN ('EFECTIVO', 'TARJETA', 'TRANSFERENCIA')),
    estado VARCHAR(12) NOT NULL DEFAULT 'PAGADO' CHECK (estado IN ('PAGADO', 'PENDIENTE')),
    FOREIGN KEY (id_estudiante) REFERENCES Estudiantes(id_estudiante)
);

-- =========================================================
-- 3. MÓDULO INSTITUCIONAL PARA IA (Microservicios :8081 y :8083)
-- =========================================================
CREATE TABLE Anuncios (
    id_anuncio INT IDENTITY(1,1) PRIMARY KEY,
    titulo VARCHAR(120) NOT NULL,
    contenido VARCHAR(1000) NOT NULL,
    categoria VARCHAR(40) NOT NULL CHECK (categoria IN ('ACADEMICO', 'ADMINISTRATIVO', 'EVENTO', 'GENERAL')),
    id_recinto INT NULL, -- NULL significa anuncio global para todos los recintos
    fecha_publicacion DATETIME2 NOT NULL DEFAULT SYSDATETIME(),
    activo BIT NOT NULL DEFAULT 1,
    FOREIGN KEY (id_recinto) REFERENCES Recintos(id_recinto)
);

CREATE TABLE ProcesosInstitucionales (
    id_proceso INT IDENTITY(1,1) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE,
    categoria VARCHAR(40) NOT NULL CHECK (categoria IN ('INSCRIPCION', 'REGISTRO', 'RETIRO', 'PAGOS', 'GRADUACION', 'GENERAL')),
    descripcion VARCHAR(500) NOT NULL,
    requisitos VARCHAR(500) NOT NULL,
    pasos VARCHAR(1000) NOT NULL,
    fecha_limite VARCHAR(80) NULL,
    activo BIT NOT NULL DEFAULT 1
);
GO

-- =========================================================
-- DATOS DE PRUEBA INICIALES
-- =========================================================
INSERT INTO Recintos (nombre, ciudad, direccion, latitud, longitud, telefono) VALUES
('Recinto Santo Domingo', 'Santo Domingo', 'Av. Abraham Lincoln #450, Distrito Nacional', 18.466333, -69.929611, '809-555-0101'),
('Recinto Santiago', 'Santiago', 'Av. Juan Pablo Duarte #120, Santiago de los Caballeros', 19.451700, -70.697030, '809-555-0202');

INSERT INTO Aulas (id_recinto, codigo_aula, edificio, piso, capacidad, latitud, longitud) VALUES
(1, 'A-101', 'Edificio Principal', 1, 35, 18.466420, -69.929510),
(1, 'LAB-204', 'Edificio de Tecnología', 2, 25, 18.466580, -69.929740),
(2, 'S-102', 'Edificio Norte', 1, 40, 19.451820, -70.696910);

INSERT INTO Carreras (nombre, facultad, creditos_totales) VALUES
('Ingeniería de Software', 'Ingeniería y Tecnología', 180),
('Administración de Empresas', 'Ciencias Económicas', 165);

INSERT INTO Profesores (nombres, apellidos, correo, especialidad) VALUES
('Carlos', 'Méndez', 'cmendez@universidad.edu.do', 'Arquitectura de Software'),
('Laura', 'Gómez', 'lgomez@universidad.edu.do', 'Bases de Datos');

INSERT INTO Asignaturas (codigo, nombre, creditos, horas_semanales) VALUES
('WEB-301', 'Arquitectura de Microservicios', 4, 4),
('BDD-202', 'Base de Datos Avanzada', 4, 4),
('ADM-101', 'Fundamentos de Administración', 3, 3);

INSERT INTO Estudiantes (matricula, nombres, apellidos, correo, fecha_nacimiento, id_carrera, id_recinto) VALUES
('2024-0001', 'Juan', 'Pérez', 'jperez@est.universidad.edu.do', '2005-04-12', 1, 1),
('2024-0002', 'María', 'Rodríguez', 'mrodriguez@est.universidad.edu.do', '2004-09-20', 2, 2);

INSERT INTO Horarios (id_asignatura, id_profesor, id_aula, periodo_academico, dia, hora_inicio, hora_fin, cupo) VALUES
(1, 1, 2, '2026-C3', 'LUNES', '18:00', '20:00', 25),
(2, 2, 1, '2026-C3', 'MIERCOLES', '18:00', '20:00', 35),
(3, 1, 3, '2026-C3', 'SABADO', '09:00', '12:00', 40);

INSERT INTO Calificaciones (id_estudiante, id_asignatura, periodo_academico, nota) VALUES
(1, 1, '2026-C3', 92.50),
(1, 2, '2026-C3', 88.00),
(2, 3, '2026-C3', 95.00);

INSERT INTO Pagos (id_estudiante, fecha, monto, concepto, metodo, estado) VALUES
(1, '2026-11-01', 12500.00, 'Cuota Cuatrimestre 2026-C3', 'TRANSFERENCIA', 'PAGADO'),
(1, '2026-11-20', 4500.00, 'Derecho a Laboratorios', 'TARJETA', 'PENDIENTE');

INSERT INTO Anuncios (titulo, contenido, categoria, id_recinto) VALUES
('Inicio de Reinscripción 2027-C1', 'La selección de asignaturas para el período 2027-C1 estará habilitada del 7 al 18 de diciembre en el portal estudiantil.', 'ACADEMICO', NULL),
('Mantenimiento Eléctrico Recinto Santo Domingo', 'El sábado 28 de noviembre habrá mantenimiento de 2:00 p.m. a 5:00 p.m. en el Edificio de Tecnología.', 'ADMINISTRATIVO', 1);

INSERT INTO ProcesosInstitucionales (nombre, categoria, descripcion, requisitos, pasos, fecha_limite) VALUES
('Reinscripción de Asignaturas', 'INSCRIPCION', 'Selección regular de materias para el próximo cuatrimestre.', 'Estar al día con los pagos y no tener bloqueos académicos.', '1. Ingresar al portal estudiantil. 2. Seleccionar asignaturas y horarios. 3. Confirmar inscripción y generar volante de pago.', '18 de diciembre de 2026'),
('Retiro de Asignaturas', 'RETIRO', 'Solicitud para retirar una o más materias sin afectar el índice académico.', 'Realizar la solicitud antes de la semana 8 del cuatrimestre.', '1. Acceder a Servicios de Registro. 2. Elegir la materia a retirar. 3. Esperar confirmación por correo en 48 horas.', 'Semana 8 de cada cuatrimestre'),
('Solicitud de Récord de Notas', 'REGISTRO', 'Emisión oficial de calificaciones acumuladas.', 'Matrícula activa y pago de arancel de RD$500.', '1. Realizar el pago en Caja o en línea. 2. Solicitar el documento en Registro. 3. Retirar en 3 días laborables.', 'Disponible todo el año');
GO