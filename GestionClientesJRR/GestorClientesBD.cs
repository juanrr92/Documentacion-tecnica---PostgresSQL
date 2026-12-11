using Npgsql;

namespace GestionClientesJRR
{
    // API de gestión: agrupa todas las operaciones contra la base de datos remota de Aiven.
    // El formulario solo llama a estos métodos y nunca escribe SQL.
    public class GestorClientesBD
    {
        // CONSTANTES
        // Sustituir TU_CONTRASEÑA por la contraseña de Aiven
        // (no subirla al repositorio ni mostrarla en capturas)
        const string CADENA_CONEXION =
            "Host=pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com;" +
            "Port=12446;" +
            "Database=GClientesJRR;" +
            "Username=avnadmin;" +
            "Password=TU_CONTRASEÑA;" +
            "SSL Mode=Require";

        // MÉTODOS

        // Abre una conexión de prueba y devuelve la versión de PostgreSQL y la base de datos conectada
        public async Task<string> ProbarConexionAsync()
        {
            // La conexión se cierra sola al salir del método (await using)
            await using NpgsqlConnection conexion = new NpgsqlConnection(CADENA_CONEXION);
            await conexion.OpenAsync();

            return $"PostgreSQL {conexion.PostgreSqlVersion} - " +
                   $"BD {conexion.Database}";
        }

        // Devuelve todos los clientes de la tabla, ordenados por apellidos y nombre
        public async Task<List<Cliente>> ObtenerClientesAsync()
        {
            List<Cliente> clientes = new List<Cliente>();

            await using NpgsqlConnection conexion = new NpgsqlConnection(CADENA_CONEXION);
            await conexion.OpenAsync();

            // Los identificadores van entre comillas porque se crearon con mayúsculas
            await using NpgsqlCommand comando = new NpgsqlCommand(
                "SELECT \"DNI\", \"Nombre\", \"Apellidos\" FROM \"ClientesJRR\" " +
                "ORDER BY \"Apellidos\", \"Nombre\"",
                conexion);
            await using NpgsqlDataReader lector = await comando.ExecuteReaderAsync();

            // Se recorre el resultado fila a fila y se crea un Cliente por cada una
            while (await lector.ReadAsync())
            {
                clientes.Add(new Cliente
                {
                    // CHAR(9) rellena con espacios: se recortan
                    DNI = lector.GetString(0).Trim(),
                    Nombre = lector.GetString(1),
                    Apellidos = lector.GetString(2)
                });
            }

            return clientes;
        }

        // Busca un cliente por su DNI; devuelve null si no existe
        public async Task<Cliente?> ObtenerClienteAsync(string dni)
        {
            await using NpgsqlConnection conexion = new NpgsqlConnection(CADENA_CONEXION);
            await conexion.OpenAsync();

            // Consulta parametrizada: el DNI se envía aparte para evitar la inyección SQL
            await using NpgsqlCommand comando = new NpgsqlCommand(
                "SELECT \"DNI\", \"Nombre\", \"Apellidos\" FROM \"ClientesJRR\" " +
                "WHERE \"DNI\" = @dni",
                conexion);
            comando.Parameters.AddWithValue("dni", dni);
            await using NpgsqlDataReader lector = await comando.ExecuteReaderAsync();

            // Si no hay ninguna fila, el cliente no existe
            if (!await lector.ReadAsync())
            {
                return null;
            }

            return new Cliente
            {
                DNI = lector.GetString(0).Trim(),
                Nombre = lector.GetString(1),
                Apellidos = lector.GetString(2)
            };
        }

        // Inserta un cliente nuevo y devuelve el número de filas insertadas
        public async Task<int> InsertarClienteAsync(Cliente cliente)
        {
            await using NpgsqlConnection conexion = new NpgsqlConnection(CADENA_CONEXION);
            await conexion.OpenAsync();

            await using NpgsqlCommand comando = new NpgsqlCommand(
                "INSERT INTO \"ClientesJRR\" (\"DNI\", \"Nombre\", \"Apellidos\") " +
                "VALUES (@dni, @nombre, @apellidos)",
                conexion);

            // Valores de los parámetros de la sentencia
            comando.Parameters.AddWithValue("dni", cliente.DNI);
            comando.Parameters.AddWithValue("nombre", cliente.Nombre);
            comando.Parameters.AddWithValue("apellidos", cliente.Apellidos);

            return await comando.ExecuteNonQueryAsync();
        }

        // Modifica el nombre y los apellidos del cliente con ese DNI y devuelve las filas modificadas
        public async Task<int> ActualizarClienteAsync(Cliente cliente)
        {
            await using NpgsqlConnection conexion = new NpgsqlConnection(CADENA_CONEXION);
            await conexion.OpenAsync();

            await using NpgsqlCommand comando = new NpgsqlCommand(
                "UPDATE \"ClientesJRR\" " +
                "SET \"Nombre\" = @nombre, \"Apellidos\" = @apellidos " +
                "WHERE \"DNI\" = @dni",
                conexion);

            // Valores de los parámetros de la sentencia
            comando.Parameters.AddWithValue("dni", cliente.DNI);
            comando.Parameters.AddWithValue("nombre", cliente.Nombre);
            comando.Parameters.AddWithValue("apellidos", cliente.Apellidos);

            return await comando.ExecuteNonQueryAsync();
        }

        // Elimina el cliente con ese DNI y devuelve las filas eliminadas
        public async Task<int> EliminarClienteAsync(string dni)
        {
            await using NpgsqlConnection conexion = new NpgsqlConnection(CADENA_CONEXION);
            await conexion.OpenAsync();

            await using NpgsqlCommand comando = new NpgsqlCommand(
                "DELETE FROM \"ClientesJRR\" WHERE \"DNI\" = @dni",
                conexion);
            comando.Parameters.AddWithValue("dni", dni);

            return await comando.ExecuteNonQueryAsync();
        }
    }
}
