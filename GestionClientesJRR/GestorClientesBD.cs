using Npgsql;

namespace GestionClientesJRR
{
    public class GestorClientesBD
    {
        // Sustituir TU_CONTRASEÑA por la contraseña de Aiven
        // (no subirla al repositorio ni mostrarla en capturas)
        private const string CadenaConexion =
            "Host=pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com;" +
            "Port=12446;" +
            "Database=GClientesJRR;" +
            "Username=avnadmin;" +
            "Password=TU_CONTRASEÑA;" +
            "SSL Mode=Require";

        public async Task<string> ProbarConexionAsync()
        {
            await using var conexion = new NpgsqlConnection(CadenaConexion);
            await conexion.OpenAsync();
            return $"PostgreSQL {conexion.PostgreSqlVersion} - " +
                   $"BD {conexion.Database}";
        }

        public async Task<List<Cliente>> ObtenerClientesAsync()
        {
            var clientes = new List<Cliente>();

            await using var conexion = new NpgsqlConnection(CadenaConexion);
            await conexion.OpenAsync();

            await using var comando = new NpgsqlCommand(
                "SELECT \"DNI\", \"Nombre\", \"Apellidos\" FROM \"ClientesJRR\" " +
                "ORDER BY \"Apellidos\", \"Nombre\"",
                conexion);
            await using var lector = await comando.ExecuteReaderAsync();

            while (await lector.ReadAsync())
            {
                clientes.Add(new Cliente
                {
                    DNI = lector.GetString(0).Trim(),
                    Nombre = lector.GetString(1),
                    Apellidos = lector.GetString(2)
                });
            }

            return clientes;
        }

        public async Task<Cliente?> ObtenerClienteAsync(string dni)
        {
            await using var conexion = new NpgsqlConnection(CadenaConexion);
            await conexion.OpenAsync();

            await using var comando = new NpgsqlCommand(
                "SELECT \"DNI\", \"Nombre\", \"Apellidos\" FROM \"ClientesJRR\" " +
                "WHERE \"DNI\" = @dni",
                conexion);
            comando.Parameters.AddWithValue("dni", dni);
            await using var lector = await comando.ExecuteReaderAsync();

            if (!await lector.ReadAsync())
                return null;

            return new Cliente
            {
                DNI = lector.GetString(0).Trim(),
                Nombre = lector.GetString(1),
                Apellidos = lector.GetString(2)
            };
        }

        public async Task<int> InsertarClienteAsync(Cliente cliente)
        {
            await using var conexion = new NpgsqlConnection(CadenaConexion);
            await conexion.OpenAsync();

            await using var comando = new NpgsqlCommand(
                "INSERT INTO \"ClientesJRR\" (\"DNI\", \"Nombre\", \"Apellidos\") " +
                "VALUES (@dni, @nombre, @apellidos)",
                conexion);
            comando.Parameters.AddWithValue("dni", cliente.DNI);
            comando.Parameters.AddWithValue("nombre", cliente.Nombre);
            comando.Parameters.AddWithValue("apellidos", cliente.Apellidos);

            return await comando.ExecuteNonQueryAsync();
        }

        public async Task<int> ActualizarClienteAsync(Cliente cliente)
        {
            await using var conexion = new NpgsqlConnection(CadenaConexion);
            await conexion.OpenAsync();

            await using var comando = new NpgsqlCommand(
                "UPDATE \"ClientesJRR\" " +
                "SET \"Nombre\" = @nombre, \"Apellidos\" = @apellidos " +
                "WHERE \"DNI\" = @dni",
                conexion);
            comando.Parameters.AddWithValue("dni", cliente.DNI);
            comando.Parameters.AddWithValue("nombre", cliente.Nombre);
            comando.Parameters.AddWithValue("apellidos", cliente.Apellidos);

            return await comando.ExecuteNonQueryAsync();
        }

        public async Task<int> EliminarClienteAsync(string dni)
        {
            await using var conexion = new NpgsqlConnection(CadenaConexion);
            await conexion.OpenAsync();

            await using var comando = new NpgsqlCommand(
                "DELETE FROM \"ClientesJRR\" WHERE \"DNI\" = @dni",
                conexion);
            comando.Parameters.AddWithValue("dni", dni);

            return await comando.ExecuteNonQueryAsync();
        }
    }
}
