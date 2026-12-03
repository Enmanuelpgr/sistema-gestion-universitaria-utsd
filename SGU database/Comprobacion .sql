EXEC sp_Estudiantes_Listar;
EXEC sp_Calificaciones_ListarPorMatricula @matricula = '2024-0001';
EXEC sp_Aulas_Listar @id_recinto = 1;
EXEC sp_Procesos_Listar;