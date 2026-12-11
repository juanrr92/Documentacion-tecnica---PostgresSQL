namespace GestionClientesJRR
{
    partial class FrmGestionClientes
    {
        private System.ComponentModel.IContainer components = null;

        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Código generado por el Diseñador de Windows Forms

        private void InitializeComponent()
        {
            dgvClientes = new DataGridView();
            grpCliente = new GroupBox();
            lblDni = new Label();
            txtDni = new TextBox();
            lblNombre = new Label();
            txtNombre = new TextBox();
            lblApellidos = new Label();
            txtApellidos = new TextBox();
            btnCargar = new Button();
            btnAnadir = new Button();
            btnModificar = new Button();
            btnEliminar = new Button();
            btnLimpiar = new Button();
            stsEstado = new StatusStrip();
            lblEstado = new ToolStripStatusLabel();
            ((System.ComponentModel.ISupportInitialize)dgvClientes).BeginInit();
            grpCliente.SuspendLayout();
            stsEstado.SuspendLayout();
            SuspendLayout();
            //
            // dgvClientes
            //
            dgvClientes.AllowUserToAddRows = false;
            dgvClientes.AllowUserToDeleteRows = false;
            dgvClientes.Anchor = AnchorStyles.Top | AnchorStyles.Bottom | AnchorStyles.Left | AnchorStyles.Right;
            dgvClientes.AutoSizeColumnsMode = DataGridViewAutoSizeColumnsMode.Fill;
            dgvClientes.ColumnHeadersHeightSizeMode = DataGridViewColumnHeadersHeightSizeMode.AutoSize;
            dgvClientes.Location = new Point(12, 12);
            dgvClientes.MultiSelect = false;
            dgvClientes.Name = "dgvClientes";
            dgvClientes.ReadOnly = true;
            dgvClientes.RowHeadersVisible = false;
            dgvClientes.SelectionMode = DataGridViewSelectionMode.FullRowSelect;
            dgvClientes.Size = new Size(480, 420);
            dgvClientes.TabIndex = 0;
            dgvClientes.SelectionChanged += dgvClientes_SelectionChanged;
            //
            // grpCliente
            //
            grpCliente.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            grpCliente.Controls.Add(lblDni);
            grpCliente.Controls.Add(txtDni);
            grpCliente.Controls.Add(lblNombre);
            grpCliente.Controls.Add(txtNombre);
            grpCliente.Controls.Add(lblApellidos);
            grpCliente.Controls.Add(txtApellidos);
            grpCliente.Location = new Point(508, 12);
            grpCliente.Name = "grpCliente";
            grpCliente.Size = new Size(240, 200);
            grpCliente.TabIndex = 1;
            grpCliente.TabStop = false;
            grpCliente.Text = "Datos del cliente";
            //
            // lblDni
            //
            lblDni.AutoSize = true;
            lblDni.Location = new Point(15, 28);
            lblDni.Name = "lblDni";
            lblDni.Text = "DNI:";
            //
            // txtDni
            //
            txtDni.CharacterCasing = CharacterCasing.Upper;
            txtDni.Location = new Point(15, 48);
            txtDni.MaxLength = 9;
            txtDni.Name = "txtDni";
            txtDni.Size = new Size(210, 23);
            txtDni.TabIndex = 0;
            //
            // lblNombre
            //
            lblNombre.AutoSize = true;
            lblNombre.Location = new Point(15, 82);
            lblNombre.Name = "lblNombre";
            lblNombre.Text = "Nombre:";
            //
            // txtNombre
            //
            txtNombre.Location = new Point(15, 102);
            txtNombre.MaxLength = 20;
            txtNombre.Name = "txtNombre";
            txtNombre.Size = new Size(210, 23);
            txtNombre.TabIndex = 1;
            //
            // lblApellidos
            //
            lblApellidos.AutoSize = true;
            lblApellidos.Location = new Point(15, 136);
            lblApellidos.Name = "lblApellidos";
            lblApellidos.Text = "Apellidos:";
            //
            // txtApellidos
            //
            txtApellidos.Location = new Point(15, 156);
            txtApellidos.MaxLength = 40;
            txtApellidos.Name = "txtApellidos";
            txtApellidos.Size = new Size(210, 23);
            txtApellidos.TabIndex = 2;
            //
            // btnCargar
            //
            btnCargar.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnCargar.Location = new Point(508, 226);
            btnCargar.Name = "btnCargar";
            btnCargar.Size = new Size(240, 32);
            btnCargar.TabIndex = 2;
            btnCargar.Text = "Cargar clientes";
            btnCargar.UseVisualStyleBackColor = true;
            btnCargar.Click += btnCargar_Click;
            //
            // btnAnadir
            //
            btnAnadir.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnAnadir.Location = new Point(508, 266);
            btnAnadir.Name = "btnAnadir";
            btnAnadir.Size = new Size(240, 32);
            btnAnadir.TabIndex = 3;
            btnAnadir.Text = "Añadir";
            btnAnadir.UseVisualStyleBackColor = true;
            btnAnadir.Click += btnAnadir_Click;
            //
            // btnModificar
            //
            btnModificar.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnModificar.Location = new Point(508, 306);
            btnModificar.Name = "btnModificar";
            btnModificar.Size = new Size(240, 32);
            btnModificar.TabIndex = 4;
            btnModificar.Text = "Modificar";
            btnModificar.UseVisualStyleBackColor = true;
            btnModificar.Click += btnModificar_Click;
            //
            // btnEliminar
            //
            btnEliminar.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnEliminar.Location = new Point(508, 346);
            btnEliminar.Name = "btnEliminar";
            btnEliminar.Size = new Size(240, 32);
            btnEliminar.TabIndex = 5;
            btnEliminar.Text = "Eliminar";
            btnEliminar.UseVisualStyleBackColor = true;
            btnEliminar.Click += btnEliminar_Click;
            //
            // btnLimpiar
            //
            btnLimpiar.Anchor = AnchorStyles.Top | AnchorStyles.Right;
            btnLimpiar.Location = new Point(508, 386);
            btnLimpiar.Name = "btnLimpiar";
            btnLimpiar.Size = new Size(240, 32);
            btnLimpiar.TabIndex = 6;
            btnLimpiar.Text = "Limpiar";
            btnLimpiar.UseVisualStyleBackColor = true;
            btnLimpiar.Click += btnLimpiar_Click;
            //
            // stsEstado
            //
            stsEstado.Items.AddRange(new ToolStripItem[] { lblEstado });
            stsEstado.Location = new Point(0, 446);
            stsEstado.Name = "stsEstado";
            stsEstado.Size = new Size(760, 22);
            stsEstado.TabIndex = 7;
            //
            // lblEstado
            //
            lblEstado.Name = "lblEstado";
            lblEstado.Size = new Size(76, 17);
            lblEstado.Text = "Sin conectar";
            //
            // FrmGestionClientes
            //
            AutoScaleDimensions = new SizeF(7F, 15F);
            AutoScaleMode = AutoScaleMode.Font;
            ClientSize = new Size(760, 468);
            Controls.Add(dgvClientes);
            Controls.Add(grpCliente);
            Controls.Add(btnCargar);
            Controls.Add(btnAnadir);
            Controls.Add(btnModificar);
            Controls.Add(btnEliminar);
            Controls.Add(btnLimpiar);
            Controls.Add(stsEstado);
            MinimumSize = new Size(700, 500);
            Name = "FrmGestionClientes";
            StartPosition = FormStartPosition.CenterScreen;
            Text = "GestionClientesJRR - Gestión de Clientes";
            Load += FrmGestionClientes_Load;
            ((System.ComponentModel.ISupportInitialize)dgvClientes).EndInit();
            grpCliente.ResumeLayout(false);
            grpCliente.PerformLayout();
            stsEstado.ResumeLayout(false);
            stsEstado.PerformLayout();
            ResumeLayout(false);
            PerformLayout();
        }

        #endregion

        private DataGridView dgvClientes;
        private GroupBox grpCliente;
        private Label lblDni;
        private TextBox txtDni;
        private Label lblNombre;
        private TextBox txtNombre;
        private Label lblApellidos;
        private TextBox txtApellidos;
        private Button btnCargar;
        private Button btnAnadir;
        private Button btnModificar;
        private Button btnEliminar;
        private Button btnLimpiar;
        private StatusStrip stsEstado;
        private ToolStripStatusLabel lblEstado;
    }
}
