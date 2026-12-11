using Npgsql;

namespace GestionClientesJRR
{
    // Formulario principal: muestra los clientes de la tabla y permite gestionarlos.
    // No contiene SQL: todas las operaciones pasan por GestorClientesBD.
    public partial class FrmGestionClientes : Form
    {
        // CONSTANTES
        const byte TAM_DNI = 9;
        const byte NUM_DIGITOS = 8;

        // ATRIBUTOS
        private readonly GestorClientesBD _gestor = new GestorClientesBD();

        // CONSTRUCTORES
        public FrmGestionClientes()
        {
            InitializeComponent();
        }

        // EVENTOS

        // Al abrir la ventana se prueba la conexión y se cargan los clientes
        private async void FrmGestionClientes_Load(object sender, EventArgs e)
        {
            await EjecutarAsync(async () =>
            {
                lblEstado.Text = "Conectando con Aiven...";
                string servidor = await _gestor.ProbarConexionAsync();
                await CargarClientesAsync();
                lblEstado.Text = $"Conectado: {servidor} - {dgvClientes.Rows.Count} clientes";
            });
        }

        // Vuelve a cargar los clientes desde la base de datos
        private async void btnCargar_Click(object sender, EventArgs e)
        {
            await EjecutarAsync(async () =>
            {
                await CargarClientesAsync();
                lblEstado.Text = $"{dgvClientes.Rows.Count} clientes cargados";
            });
        }

        // Inserta un cliente nuevo con los datos del formulario
        private async void btnAnadir_Click(object sender, EventArgs e)
        {
            // Si los datos no son válidos, LeerFormulario ya ha avisado al usuario
            Cliente? cliente = LeerFormulario();
            if (cliente == null)
            {
                return;
            }

            await EjecutarAsync(async () =>
            {
                await _gestor.InsertarClienteAsync(cliente);
                await CargarClientesAsync();
                LimpiarFormulario();
                lblEstado.Text = $"Cliente {cliente.DNI} añadido";
            });
        }

        // Modifica el nombre y los apellidos del cliente con el DNI del formulario
        private async void btnModificar_Click(object sender, EventArgs e)
        {
            Cliente? cliente = LeerFormulario();
            if (cliente == null)
            {
                return;
            }

            await EjecutarAsync(async () =>
            {
                int filas = await _gestor.ActualizarClienteAsync(cliente);

                // Ninguna fila modificada: no hay ningún cliente con ese DNI
                if (filas == 0)
                {
                    MessageBox.Show($"No existe ningún cliente con DNI {cliente.DNI}.", "Modificar",
                        MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return;
                }

                await CargarClientesAsync();
                lblEstado.Text = $"Cliente {cliente.DNI} modificado";
            });
        }

        // Elimina el cliente con el DNI del formulario, pidiendo confirmación antes
        private async void btnEliminar_Click(object sender, EventArgs e)
        {
            string dni = txtDni.Text.Trim();

            if (dni == "")
            {
                MessageBox.Show("Selecciona un cliente de la tabla o escribe su DNI.", "Eliminar",
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            // Si el usuario no confirma, no se borra nada
            if (MessageBox.Show($"¿Eliminar el cliente con DNI {dni}?", "Eliminar",
                    MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes)
            {
                return;
            }

            await EjecutarAsync(async () =>
            {
                int filas = await _gestor.EliminarClienteAsync(dni);
                await CargarClientesAsync();
                LimpiarFormulario();

                if (filas > 0)
                {
                    lblEstado.Text = $"Cliente {dni} eliminado";
                }
                else
                {
                    lblEstado.Text = $"No existe ningún cliente con DNI {dni}";
                }
            });
        }

        // Vacía los campos del formulario
        private void btnLimpiar_Click(object sender, EventArgs e)
        {
            LimpiarFormulario();
        }

        // Al seleccionar una fila de la tabla, sus datos pasan a los campos del formulario
        private void dgvClientes_SelectionChanged(object sender, EventArgs e)
        {
            if (dgvClientes.CurrentRow?.DataBoundItem is Cliente cliente)
            {
                txtDni.Text = cliente.DNI;
                txtNombre.Text = cliente.Nombre;
                txtApellidos.Text = cliente.Apellidos;
            }
        }

        // MÉTODOS

        // Pide los clientes a la API y los muestra en la tabla
        private async Task CargarClientesAsync()
        {
            // Las columnas se generan solas a partir de las propiedades de Cliente
            dgvClientes.DataSource = await _gestor.ObtenerClientesAsync();
        }

        // Lee y valida los datos del formulario; devuelve null si no son válidos
        private Cliente? LeerFormulario()
        {
            Cliente cliente = new Cliente
            {
                DNI = txtDni.Text.Trim(),
                Nombre = txtNombre.Text.Trim(),
                Apellidos = txtApellidos.Text.Trim()
            };

            if (!DniValido(cliente.DNI))
            {
                MessageBox.Show("El DNI debe tener 8 números y una letra (por ejemplo, 12345678Z).", "Datos no válidos",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
                txtDni.Focus();
                return null;
            }
            if (cliente.Nombre == "" || cliente.Apellidos == "")
            {
                MessageBox.Show("Todos los campos son obligatorios.", "Datos no válidos",
                    MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return null;
            }

            return cliente;
        }

        // Comprueba el formato del DNI: 8 dígitos y una letra mayúscula (la misma regla que el CHECK de la tabla)
        private bool DniValido(string dni)
        {
            if (dni.Length != TAM_DNI)
            {
                return false;
            }

            // Los 8 primeros caracteres deben ser dígitos del 0 al 9
            for (int i = 0; i < NUM_DIGITOS; i++)
            {
                if (dni[i] < '0' || dni[i] > '9')
                {
                    return false;
                }
            }

            // El último carácter debe ser una letra mayúscula de la A a la Z
            char letra = dni[NUM_DIGITOS];
            if (letra < 'A' || letra > 'Z')
            {
                return false;
            }

            return true;
        }

        // Quita la selección de la tabla, vacía los campos y deja el cursor en el DNI
        private void LimpiarFormulario()
        {
            dgvClientes.ClearSelection();
            txtDni.Clear();
            txtNombre.Clear();
            txtApellidos.Clear();
            txtDni.Focus();
        }

        // Ejecuta una operación contra la base de datos controlando la espera y los errores
        private async Task EjecutarAsync(Func<Task> operacion)
        {
            // Mientras se espera la respuesta de Aiven: cursor de espera y botones desactivados
            UseWaitCursor = true;
            ActivarBotones(false);

            try
            {
                await operacion();
            }
            // Código 23505: ya existe un cliente con esa clave primaria
            catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
            {
                MostrarError("Ya existe un cliente con ese DNI.");
            }
            // Código 23514: el DNI no cumple la restricción CHECK de la tabla
            catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.CheckViolation)
            {
                MostrarError("El DNI no tiene un formato válido.");
            }
            // Cualquier otro error (conexión, credenciales...) se muestra sin cerrar la aplicación
            catch (Exception ex)
            {
                MostrarError($"Error al acceder a la base de datos:\n{ex.Message}");
            }
            finally
            {
                // Pase lo que pase, la ventana vuelve a quedar operativa
                ActivarBotones(true);
                UseWaitCursor = false;
            }
        }

        // Activa o desactiva todos los botones del formulario
        private void ActivarBotones(bool activos)
        {
            btnCargar.Enabled = activos;
            btnAnadir.Enabled = activos;
            btnModificar.Enabled = activos;
            btnEliminar.Enabled = activos;
            btnLimpiar.Enabled = activos;
        }

        // Muestra un mensaje de error y lo indica en la barra de estado
        private void MostrarError(string mensaje)
        {
            lblEstado.Text = "Error";
            MessageBox.Show(mensaje, "GestionClientesJRR", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
