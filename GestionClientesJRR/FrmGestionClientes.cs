using System.Text.RegularExpressions;
using Npgsql;

namespace GestionClientesJRR
{
    public partial class FrmGestionClientes : Form
    {
        private readonly GestorClientesBD gestor = new GestorClientesBD();

        public FrmGestionClientes()
        {
            InitializeComponent();
        }

        private async void FrmGestionClientes_Load(object sender, EventArgs e)
        {
            await EjecutarAsync(async () =>
            {
                lblEstado.Text = "Conectando con Aiven...";
                string servidor = await gestor.ProbarConexionAsync();
                await CargarClientesAsync();
                lblEstado.Text = $"Conectado: {servidor} - {dgvClientes.Rows.Count} clientes";
            });
        }

        private async void btnCargar_Click(object sender, EventArgs e)
        {
            await EjecutarAsync(async () =>
            {
                await CargarClientesAsync();
                lblEstado.Text = $"{dgvClientes.Rows.Count} clientes cargados";
            });
        }

        private async void btnAnadir_Click(object sender, EventArgs e)
        {
            Cliente? cliente = LeerFormulario();
            if (cliente == null) return;

            await EjecutarAsync(async () =>
            {
                await gestor.InsertarClienteAsync(cliente);
                await CargarClientesAsync();
                LimpiarFormulario();
                lblEstado.Text = $"Cliente {cliente.DNI} añadido";
            });
        }

        private async void btnModificar_Click(object sender, EventArgs e)
        {
            Cliente? cliente = LeerFormulario();
            if (cliente == null) return;

            await EjecutarAsync(async () =>
            {
                int filas = await gestor.ActualizarClienteAsync(cliente);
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

        private async void btnEliminar_Click(object sender, EventArgs e)
        {
            string dni = txtDni.Text.Trim();
            if (dni == "")
            {
                MessageBox.Show("Selecciona un cliente de la tabla o escribe su DNI.", "Eliminar",
                    MessageBoxButtons.OK, MessageBoxIcon.Information);
                return;
            }

            if (MessageBox.Show($"¿Eliminar el cliente con DNI {dni}?", "Eliminar",
                    MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes)
                return;

            await EjecutarAsync(async () =>
            {
                int filas = await gestor.EliminarClienteAsync(dni);
                await CargarClientesAsync();
                LimpiarFormulario();
                lblEstado.Text = filas > 0 ? $"Cliente {dni} eliminado" : $"No existe ningún cliente con DNI {dni}";
            });
        }

        private void btnLimpiar_Click(object sender, EventArgs e)
        {
            LimpiarFormulario();
        }

        private void dgvClientes_SelectionChanged(object sender, EventArgs e)
        {
            if (dgvClientes.CurrentRow?.DataBoundItem is Cliente cliente)
            {
                txtDni.Text = cliente.DNI;
                txtNombre.Text = cliente.Nombre;
                txtApellidos.Text = cliente.Apellidos;
            }
        }

        private async Task CargarClientesAsync()
        {
            dgvClientes.DataSource = await gestor.ObtenerClientesAsync();
        }

        private Cliente? LeerFormulario()
        {
            var cliente = new Cliente
            {
                DNI = txtDni.Text.Trim(),
                Nombre = txtNombre.Text.Trim(),
                Apellidos = txtApellidos.Text.Trim()
            };

            if (!Regex.IsMatch(cliente.DNI, "^[0-9]{8}[A-Z]$"))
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

        private void LimpiarFormulario()
        {
            dgvClientes.ClearSelection();
            txtDni.Clear();
            txtNombre.Clear();
            txtApellidos.Clear();
            txtDni.Focus();
        }

        private async Task EjecutarAsync(Func<Task> operacion)
        {
            UseWaitCursor = true;
            ActivarBotones(false);
            try
            {
                await operacion();
            }
            catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.UniqueViolation)
            {
                MostrarError("Ya existe un cliente con ese DNI.");
            }
            catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.CheckViolation)
            {
                MostrarError("El DNI no tiene un formato válido.");
            }
            catch (Exception ex)
            {
                MostrarError($"Error al acceder a la base de datos:\n{ex.Message}");
            }
            finally
            {
                ActivarBotones(true);
                UseWaitCursor = false;
            }
        }

        private void ActivarBotones(bool activos)
        {
            btnCargar.Enabled = activos;
            btnAnadir.Enabled = activos;
            btnModificar.Enabled = activos;
            btnEliminar.Enabled = activos;
            btnLimpiar.Enabled = activos;
        }

        private void MostrarError(string mensaje)
        {
            lblEstado.Text = "Error";
            MessageBox.Show(mensaje, "GestionClientesJRR", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}
