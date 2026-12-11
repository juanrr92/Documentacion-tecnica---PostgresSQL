namespace GestionClientesJRR
{
    // Modelo: representa una fila de la tabla "ClientesJRR", con una propiedad por columna
    public class Cliente
    {
        // ATRIBUTOS
        private string _dni = "";
        private string _nombre = "";
        private string _apellidos = "";

        // PROPIEDADES
        // El DataGridView genera sus columnas a partir de estas propiedades, en este orden
        public string DNI
        {
            get
            {
                return _dni;
            }
            set
            {
                _dni = value;
            }
        }

        public string Nombre
        {
            get
            {
                return _nombre;
            }
            set
            {
                _nombre = value;
            }
        }

        public string Apellidos
        {
            get
            {
                return _apellidos;
            }
            set
            {
                _apellidos = value;
            }
        }
    }
}
