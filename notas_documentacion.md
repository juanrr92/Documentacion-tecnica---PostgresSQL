# Práctica 3: Documentación Técnica — Notas para el documento

> Borrador de contenido para trasladar al documento de Google Docs.
> `[📸 archivo.png]` indica dónde va cada captura. Todas están en la carpeta `capturas/`.

---

## Estado del trabajo (para retomar)

| Tarea | Estado |
|---|---|
| 1. Instancia de PostgreSQL en Aiven | ✅ Completa (capturas T1_01 a T1_08) |
| 2. Cliente DBeaver | ✅ Completa (capturas T2_01 a T2_04) |
| 3. Base de datos `GClientesJRR`, tabla `ClientesJRR`, 6 clientes | ✅ Completa (capturas T3_01 a T3_06) |
| 4. Aplicación `GestionClientesJRR` | ✅ Completa (capturas T4_01 a T4_06; código en `GestionClientesJRR/`) |
| Documento final en Word | ✅ `documento/Practica3_Documentacion_Tecnica_JRR.docx` |

**Siguiente paso (Tarea 4):**
- Lenguaje: **C#** en **Visual Studio Community** (.NET)
- Tipo de proyecto: **Aplicación de Windows Forms (C#)** sobre **.NET 10** (decidido)
- Componente de conexión: **Npgsql**, desde el gestor de paquetes NuGet
- Comprobar en Visual Studio Installer que está instalada la carga de trabajo **"Desarrollo de escritorio de .NET"**
- Plan: 1) crear el proyecto `GestionClientesJRR` → 2) instalar Npgsql con NuGet → 3) API de gestión (`Cliente` + `GestorClientesBD`: listar, buscar, insertar, modificar, eliminar) → 4) formulario con `DataGridView` y botones → 5) ejecutar y probar

**Datos de conexión** (la contraseña no se guarda aquí; está en la consola de Aiven):
`Host=pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com; Port=12446; Database=GClientesJRR; Username=avnadmin; SSL Mode=Require`

**Recordatorio:** el plan Free de Aiven apaga el servicio si no se usa. Si al volver no conecta, entra en la consola de Aiven y enciéndelo (*Power on*).

---

## Requisitos del documento (checklist final)

- [ ] Portada
- [ ] Índice automático
- [ ] Encabezados y pies de página
- [ ] Niveles de esquema (Título 1, Título 2, Título 3)
- [ ] Formatos de fuente y párrafo
- [ ] Imágenes (capturas)
- [ ] Webgrafía
- [ ] Contenidos

---

## 1. Instalación de la instancia del SGBD PostgreSQL en Aiven

### 1.1 Creación de la instancia

Para la instalación del servidor de base de datos se ha usado **Aiven for PostgreSQL**, un servicio en la nube que ofrece instancias de PostgreSQL gestionadas. Su capa gratuita permite crear un servidor remoto sin coste y sin tarjeta de crédito.

Desde la consola de Aiven (https://console.aiven.io) se pulsa **"Create service"**, se elige **PostgreSQL** y se configura el servicio con estas opciones:

- **Service tier: Free.** Es gratuito para siempre, pero el servicio se apaga solo si no se usa y no permite integraciones ni *connection pooling*.
- **Cloud: Europe.** En el plan gratuito solo se puede elegir el continente; el proveedor y la región concreta solo se eligen en el plan *Professional*.
- **Plan: Free-1-1gb**, con 1 máquina virtual, 1 CPU, 1 GB de RAM y 1 GB de almacenamiento.
- **Nombre del servicio: `pg-juanrr`.** No se puede cambiar después de crearlo.
- **Versión: PostgreSQL 18.** Viene fijada en el plan gratuito.
- **Precio mensual:** gratuito.

`[📸 T1_01_configuracion_servicio.png]`

Al pulsar **"Create service"** la instancia tarda unos minutos en desplegarse. Cuando termina aparece el mensaje *"Your service is READY!"* y el estado pasa a **Running**. En el apartado *Connection information* se muestran los parámetros de conexión:

| Parámetro | Valor |
|---|---|
| Host | `pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com` |
| Port | `12446` (no es el 5432 estándar de PostgreSQL) |
| Database name | `defaultdb` |
| User | `avnadmin` |
| Password | Oculta (se revela con el icono del ojo) |
| SSL mode | `require` (solo admite conexiones cifradas) |
| CA certificate | Certificado para verificar el servidor |
| Connection limit | 20 conexiones simultáneas |

También se ofrece una **Service URI** que reúne todos los parámetros en una sola cadena:
`postgres://avnadmin:<password>@<host>:12446/defaultdb?sslmode=require`

`[📸 T1_02_datos_instancia.png]`

Más abajo, en la misma página del servicio, se muestran otros detalles de la instancia:

- **Service plan usage:** uso de memoria (63 %) y de almacenamiento (2,2 % de 1 GB) en la última hora.
- **Backups and forking:** al arrancar se hace una copia de seguridad inicial para recuperación ante desastres.
- **Maintenance:** versión PostgreSQL 18.7, con fin de soporte (*End of life*) el 7 de noviembre de 2030. Las tareas de mantenimiento se hacen los domingos a partir de las 05:53 UTC.
- **Cloud and network:** Aiven ha asignado el proveedor **DigitalOcean** en la región **ams** (Ámsterdam), con despliegue en **Internet pública**. La **lista de IP permitidas** (*IP address allowlist*) está en **"Open to all"**: se aceptan conexiones desde cualquier dirección IP, por lo que no hace falta configurar nada en la instancia para conectarse desde el cliente. Aiven lo marca con un aviso ⚠️, porque en un entorno real conviene limitarla a las IP desde las que se va a trabajar.
- **Read replica:** las réplicas de lectura no están disponibles en el plan gratuito.

`[📸 T1_03_detalles_instancia.png]`

### 1.2 Conexión con el cliente sin configurar

En este apartado se intenta conectar al servidor con el cliente elegido en el punto 2 (**DBeaver**) sin ajustar la configuración: se indica solo el host del servidor y se dejan los valores por defecto del controlador.

Se crea una conexión nueva (icono del enchufe con "+" → **PostgreSQL** → *Siguiente*) y solo se rellena el campo **Servidor** con el host de Aiven. El resto se queda por defecto:

- Puerto: `5432`
- Base de datos: `postgres`
- Usuario: `postgres`
- Contraseña: vacía

`[📸 T1_04_conexion_sin_configurar.png]`

Al pulsar **"Probar conexión..."** por primera vez, DBeaver avisa de que faltan los archivos del **controlador JDBC de PostgreSQL** y ofrece descargarlos. Se aceptan y se descargan solos desde el repositorio de Maven. Este paso solo hace falta la primera vez que se conecta a un SGBD de este tipo.

#### Problemas encontrados

**Problema 1: tiempo de espera agotado**

- **Error:** `Connection attempt timed out`
- **Causa:** DBeaver usa el puerto por defecto de PostgreSQL (`5432`), pero Aiven no lo usa: cada servicio tiene un puerto propio, en este caso `12446`. El servidor no responde en el 5432 y la conexión agota el tiempo de espera.
- **Solución:** indicar el puerto que muestra Aiven en *Connection information* (`12446`).

`[📸 T1_05_error_timeout.png]`

**Problema 2: autenticación SCRAM sin contraseña**

- **Error:** `The server requested SCRAM-based authentication, but no password was provided`
- **Causa:** con el puerto correcto el servidor ya responde, pero exige autenticación **SCRAM-SHA-256** (el método de contraseña cifrada que usa PostgreSQL por defecto) y no se ha enviado contraseña. Además, el usuario por defecto `postgres` no es el que crea Aiven.
- **Solución:** usar las credenciales que indica Aiven en *Connection information*: usuario `avnadmin` y su contraseña.

`[📸 T1_06_error_autenticacion.png]`

**Problema 3: la base de datos no existe**

- **Error:** `FATAL: database "postgres" does not exist`
- **Causa:** las credenciales ya son correctas y el servidor acepta la autenticación, pero DBeaver intenta abrir la base de datos por defecto de PostgreSQL (`postgres`). En Aiven no existe: la base de datos inicial se llama **`defaultdb`**.
- **Solución:** indicar `defaultdb` en el campo *Base de datos*.

`[📸 T1_07_error_base_datos.png]`

#### Resultado

Con el puerto `12446`, el usuario `avnadmin`, su contraseña y la base de datos `defaultdb`, la conexión funciona (1572 ms). El servidor responde con **PostgreSQL 18.7** sobre Linux x86_64 y DBeaver usa el controlador **PostgreSQL JDBC Driver 42.7.14**.

`[📸 T1_08_conexion_correcta.png]`

**Conclusión:** de los parámetros por defecto del cliente, tres no coinciden con los de Aiven: el **puerto**, las **credenciales** y la **base de datos**. Hay que tomarlos siempre del apartado *Connection information* del servicio.

**Nota sobre SSL:** aunque Aiven exige SSL (`sslmode=require`), la conexión funciona sin configurarlo porque el controlador JDBC usa por defecto `sslmode=prefer`, que cifra la conexión si el servidor lo admite pero **no verifica el certificado** del servidor.

---

## 2. Conexión con el cliente

### 2.1 Investigación de aplicaciones cliente gratuitas

Existen varias aplicaciones gratuitas para conectarse a PostgreSQL y gestionar sus bases de datos, parecidas a MySQL Workbench:

| Cliente | Tipo | Características |
|---|---|---|
| **DBeaver Community** | Escritorio (Windows, macOS, Linux) | Gratuito y de código abierto. Admite muchos SGBD (PostgreSQL, MySQL, Oracle, SQLite...). Incluye editor SQL, diagramas ER y exportación de datos. Es el más parecido a Workbench. |
| **pgAdmin 4** | Escritorio / web | Cliente oficial de PostgreSQL. Muy completo para la administración, pero solo sirve para PostgreSQL. |
| **Beekeeper Studio** | Escritorio | Interfaz sencilla y moderna. La versión gratuita tiene funciones limitadas. |
| **Editor SQL de Aiven** | Online | Viene integrado en la consola de Aiven. Permite lanzar consultas sin instalar nada, pero es muy básico. |

Se ha elegido **DBeaver Community** porque es gratuito, multiplataforma, admite varios SGBD y su interfaz se parece a la de MySQL Workbench.

### 2.2 Instalación de DBeaver

1. Se descarga el instalador de **DBeaver Community** para Windows desde https://dbeaver.io/download/
2. Se ejecuta el instalador y se dejan las opciones por defecto.

La primera vez que se abre, DBeaver pregunta si se quiere crear una base de datos de ejemplo. Se responde que no.

### 2.3 Aspectos principales de la interfaz

`[📸 T2_01_interfaz_dbeaver.png]`

- **Barra de menús y barra de herramientas** (arriba). Desde ahí se crean conexiones (icono del enchufe con "+"), se abre el editor SQL y se confirman o deshacen transacciones.
- **Database Navigator** (panel izquierdo). Muestra en árbol las conexiones, bases de datos, esquemas, tablas y demás objetos.
- **Área de edición** (centro). Ahí se abren el editor SQL, los datos de las tablas y las propiedades de los objetos.
- **Panel de proyectos** (abajo a la izquierda). Organiza las conexiones por proyecto.
- **Panel de resultados** (debajo del editor). Muestra los resultados de las consultas en forma de tabla.

### 2.4 Conexión con el servidor remoto

A partir de los problemas del apartado 1.2, la conexión definitiva se configura con los parámetros de *Connection information* de Aiven:

| Campo en DBeaver | Valor |
|---|---|
| Servidor | `pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com` |
| Puerto | `12446` |
| Base de datos | `defaultdb` |
| Nombre de usuario | `avnadmin` |
| Contraseña | La de Aiven (se copia con el icono de copiar, sin mostrarla) |
| Nombre de conexión | `Aiven - pg-juanrr` |

Además, con el botón **"+ SSH, SSL, ..."** se añade la pestaña **SSL** y se establece el **Modo SSL** en `require`, el mismo que indica Aiven. Así el cliente solo acepta conexiones cifradas, en lugar del `prefer` por defecto, que permitiría conectar sin cifrar si el servidor no ofreciera SSL. Los certificados son opcionales: Aiven no pide certificado de cliente, y el certificado de CA solo hace falta con los modos `verify-ca` o `verify-full`, que además comprueban la identidad del servidor.

`[📸 T2_02_configuracion_ssl.png]`

Al pulsar **"Probar conexión..."** con SSL en modo `require`, la conexión se establece correctamente (1175 ms) con el mismo servidor (PostgreSQL 18.7) y el mismo controlador (PostgreSQL JDBC Driver 42.7.14).

`[📸 T2_03_conexion_ssl_correcta.png]`

Después se pulsa **Finalizar**. La conexión aparece en el *Database Navigator*, desde donde se recorre su estructura: conexión → *Bases de Datos* → `defaultdb`.

`[📸 T2_04_conexion_navegador.png]`

---

## 3. Creación de una base de datos

### 3.1 Creación de la base de datos `GClientesJRR`

**Nota sobre mayúsculas:** PostgreSQL pasa a minúsculas los identificadores escritos sin comillas (`GClientesJRR` se guardaría como `gclientesjrr`). Para conservar el nombre exacto que pide el enunciado, se crea entre comillas dobles: `"GClientesJRR"`.

Primero se intenta crear desde el asistente de DBeaver (clic derecho en **Bases de Datos** → **Crear nueva base de datos**), lo que da lugar a dos problemas.

**Problema 1: modo de múltiples bases de datos desactivado**

- **Error:** *"No se puede crear una base de datos si el modo de múltiples bases de datos está desactivado. Active la opción 'Mostrar todas las bases de datos' en la configuración de la conexión."*
- **Causa:** por defecto la conexión trabaja solo con la base de datos indicada al configurarla (`defaultdb`).
- **Solución:** clic derecho en la conexión → **Editar conexión** (`F4`) → pestaña **General** → marcar **"Mostrar todas las bases de datos"**.

**Problema 2: permiso denegado sobre el tablespace**

- **Error:** `SQL Error [42501]: ERROR: permission denied for tablespace pg_default`
- **Causa:** el asistente de DBeaver genera la sentencia `CREATE DATABASE` indicando de forma explícita el *tablespace* `pg_default`. En Aiven el usuario `avnadmin` no es superusuario, por seguridad del servicio gestionado, y no tiene permiso para indicar *tablespaces* de forma explícita.
- **Solución:** crear la base de datos con una sentencia SQL sin la cláusula `TABLESPACE`. Así se usa el *tablespace* por defecto sin pedir permisos especiales.

`[📸 T3_01_asistente_crear_bd.png]` (en el asistente se ve el campo *Espacio de tablas* con `pg_default`, que es lo que provoca el error)

**Creación mediante SQL**

Desde el **Editor SQL** de DBeaver (clic derecho en la conexión → *Editor SQL* → *Abrir script SQL*, o `Ctrl + ]`) se ejecuta con `Ctrl + Enter`:

```sql
CREATE DATABASE "GClientesJRR";
```

El panel *Estadísticas* confirma que la sentencia se ha ejecutado sin errores (0,37 s). El modo de transacción está en **Auto** (*auto-commit*), necesario porque `CREATE DATABASE` no se puede ejecutar dentro de una transacción.

`[📸 T3_02_crear_base_datos_sql.png]`

Al actualizar el navegador (`F5` sobre *Bases de Datos*), la nueva base de datos `GClientesJRR` aparece junto a `defaultdb` y `_aiven`. Esta última es una base de datos interna que Aiven usa para gestionar el servicio y no debe modificarse.

`[📸 T3_03_base_datos_creada.png]`

### 3.2 Creación de la tabla `ClientesJRR`

Se selecciona `GClientesJRR` en el navegador y se abre un script nuevo (`Ctrl + ]`). En la barra de herramientas debe aparecer **`public@GClientesJRR`**, lo que confirma que el editor trabaja sobre la nueva base de datos (esquema `public`) y no sobre `defaultdb`.

```sql
CREATE TABLE "ClientesJRR" (
    "DNI"       CHAR(9)     PRIMARY KEY CHECK ("DNI" ~ '^[0-9]{8}[A-Z]$'),
    "Nombre"    VARCHAR(20) NOT NULL,
    "Apellidos" VARCHAR(40) NOT NULL
);
```

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `DNI` | `CHAR(9)` | `PRIMARY KEY`, `CHECK` | DNI del cliente. La clave primaria lo hace obligatorio y único. El `CHECK` con la expresión regular `^[0-9]{8}[A-Z]$` obliga a que tenga 8 números y una letra mayúscula. |
| `Nombre` | `VARCHAR(20)` | `NOT NULL` | Nombre del cliente, máximo 20 caracteres, obligatorio. |
| `Apellidos` | `VARCHAR(40)` | `NOT NULL` | Apellidos del cliente, máximo 40 caracteres, obligatorio. |

La sentencia se ejecuta sin errores (0,077 s).

`[📸 T3_04_crear_tabla.png]`

En el navegador se comprueba la estructura de la tabla en `GClientesJRR → Esquemas → public → Tablas → ClientesJRR → Columnas`. Aparecen sus tres columnas: `DNI (bpchar(9))`, `Nombre (varchar(20))` y `Apellidos (varchar(40))`. `bpchar` (*blank-padded char*) es el nombre interno de PostgreSQL para `CHAR`: rellena con espacios hasta la longitud fija.

`[📸 T3_05_estructura_tabla.png]`

### 3.3 Inserción de clientes

Se insertan 6 clientes de prueba (el enunciado pide al menos 5) con una sola sentencia `INSERT` de varias filas, y se comprueba el resultado con un `SELECT`:

```sql
INSERT INTO "ClientesJRR" ("DNI", "Nombre", "Apellidos") VALUES
    ('12345678Z', 'Ana',    'García López'),
    ('11111111H', 'Luis',   'Martínez Ruiz'),
    ('22222222J', 'María',  'Fernández Gómez'),
    ('33333333P', 'Carlos', 'Sánchez Pérez'),
    ('44444444A', 'Lucía',  'Romero Díaz'),
    ('87654321X', 'Javier', 'Moreno Torres');

SELECT * FROM "ClientesJRR";
```

Los DNI son ficticios, pero con la letra de control correcta.

Como hay dos sentencias, el script se ejecuta completo con **`Alt + X`** en lugar de `Ctrl + Enter`, que ejecuta solo la sentencia donde está el cursor. DBeaver muestra el resultado de cada sentencia en una pestaña: *Estadísticas 1* para el `INSERT` y *ClientesJRR 1* con los datos del `SELECT`.

`[📸 T3_06_insercion_clientes.png]`

---

## 4. Creación de una aplicación de prueba

### 4.1 Creación del proyecto

La aplicación de prueba se desarrolla en **C#** con **Visual Studio Community 2026**, como proyecto de tipo **Aplicación de Windows Forms** sobre **.NET 10** (versión con soporte a largo plazo). Windows Forms permite crear interfaces de escritorio arrastrando controles y ofrece el control `DataGridView`, que muestra datos en forma de tabla.

Para que aparezca la plantilla *Aplicación de Windows Forms* hace falta la carga de trabajo **"Desarrollo de escritorio de .NET"**. Si no está, se añade desde **Visual Studio Installer** → *Visual Studio Community 2026* → **Modificar** → *Cargas de trabajo*.

En Visual Studio: **Crear un proyecto** → **Aplicación de Windows Forms** (C#; no la variante *.NET Framework*) → nombre **`GestionClientesJRR`** → framework **.NET 10.0** → **Crear**. Se abre el diseñador con el formulario vacío `Form1`.

`[📸 T4_01_proyecto_creado.png]`

### 4.2 Descarga, instalación e incorporación del componente Npgsql

Para que la aplicación se comunique con la base de datos remota se usa **Npgsql**, el proveedor de datos ADO.NET de código abierto para PostgreSQL. Es el equivalente al controlador JDBC que usa DBeaver, pero para .NET. Proporciona las clases `NpgsqlConnection` (conexión), `NpgsqlCommand` (sentencias SQL) y `NpgsqlDataReader` (lectura de resultados).

El componente se distribuye como paquete **NuGet**, el gestor de paquetes de .NET. Visual Studio lo descarga desde el repositorio oficial **nuget.org**, lo instala y lo añade como dependencia del proyecto:

1. En el **Explorador de soluciones**, clic derecho sobre el proyecto `GestionClientesJRR` → **Administrar paquetes NuGet...**
2. En la pestaña **Examinar** se busca `Npgsql`.
3. Se selecciona el paquete **Npgsql**, con autor verificado y más de 1.000 millones de descargas. No se eligen `Npgsql.EntityFrameworkCore.PostgreSQL` (para usar el ORM Entity Framework Core) ni los demás complementos (JSON, datos geográficos, telemetría...), porque la aplicación trabajará con SQL directo.
4. Se pulsa **Instalar** con la última versión estable, **11.0.0**, y se aceptan los cambios. NuGet descarga el paquete y sus dependencias desde nuget.org.

Una vez instalado, el panel derecho muestra **Instalado: 11.0.0** y el botón *Desinstalar*. La pestaña *LÉAME* incluye un ejemplo rápido (*Quickstart*) de uso de la librería.

`[📸 T4_02_nuget_npgsql.png]`

Para comprobar que el componente se ha **incorporado** al proyecto, en el **Explorador de soluciones** se despliega `GestionClientesJRR` → **Dependencias** → **Paquetes**, donde aparece **Npgsql (11.0.0)**. Visual Studio también lo ha registrado en el archivo del proyecto (`GestionClientesJRR.csproj`) como referencia de paquete:

```xml
<PackageReference Include="Npgsql" Version="11.0.0" />
```

Así, cualquiera que abra o compile el proyecto descarga el componente automáticamente (*restauración de paquetes NuGet*), sin copiar librerías a mano.

`[📸 T4_03_npgsql_instalado.png]`

### 4.3 API de gestión de la base de datos

La API de acceso a datos se separa de la interfaz en dos clases, añadidas con **Proyecto → Agregar clase...**:

- **`Cliente`**: el **modelo**. Representa una fila de la tabla `ClientesJRR`, con una propiedad por columna.
- **`GestorClientesBD`**: la **API de gestión**. Agrupa todas las operaciones contra la base de datos remota. El formulario solo llama a sus métodos y nunca escribe SQL. Así, si cambiara el SGBD, solo habría que modificar esta clase.

El código completo está en la carpeta `GestionClientesJRR/` del repositorio (`Cliente.cs` y `GestorClientesBD.cs`).

#### Clase `Cliente`

```csharp
public class Cliente
{
    public string DNI { get; set; } = "";
    public string Nombre { get; set; } = "";
    public string Apellidos { get; set; } = "";
}
```

#### Cadena de conexión

La conexión se configura con los mismos parámetros que en DBeaver (apartado 2.4), pero apuntando a la base de datos `GClientesJRR`:

```csharp
private const string CadenaConexion =
    "Host=pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com;" +
    "Port=12446;" +
    "Database=GClientesJRR;" +
    "Username=avnadmin;" +
    "Password=********;" +
    "SSL Mode=Require";
```

`SSL Mode=Require` obliga a que la conexión vaya cifrada, como exige Aiven. La contraseña no se muestra en el documento ni se sube al repositorio.

#### Métodos de la API

| Método | Sentencia SQL | Devuelve |
|---|---|---|
| `ProbarConexionAsync()` | (abre la conexión) | Versión de PostgreSQL y base de datos conectada |
| `ObtenerClientesAsync()` | `SELECT ... ORDER BY "Apellidos", "Nombre"` | Lista de todos los clientes |
| `ObtenerClienteAsync(dni)` | `SELECT ... WHERE "DNI" = @dni` | El cliente, o `null` si no existe |
| `InsertarClienteAsync(cliente)` | `INSERT INTO "ClientesJRR" ...` | Filas insertadas |
| `ActualizarClienteAsync(cliente)` | `UPDATE "ClientesJRR" SET ... WHERE "DNI" = @dni` | Filas modificadas |
| `EliminarClienteAsync(dni)` | `DELETE FROM "ClientesJRR" WHERE "DNI" = @dni` | Filas eliminadas |

Ejemplo de método (lectura de todos los clientes):

```csharp
public async Task<List<Cliente>> ObtenerClientesAsync()
{
    var clientes = new List<Cliente>();

    await using var conexion = new NpgsqlConnection(CadenaConexion);
    await conexion.OpenAsync();

    await using var comando = new NpgsqlCommand(
        "SELECT \"DNI\", \"Nombre\", \"Apellidos\" FROM \"ClientesJRR\" ORDER BY \"Apellidos\", \"Nombre\"",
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
```

Ejemplo de método con parámetros (inserción):

```csharp
public async Task<int> InsertarClienteAsync(Cliente cliente)
{
    await using var conexion = new NpgsqlConnection(CadenaConexion);
    await conexion.OpenAsync();

    await using var comando = new NpgsqlCommand(
        "INSERT INTO \"ClientesJRR\" (\"DNI\", \"Nombre\", \"Apellidos\") VALUES (@dni, @nombre, @apellidos)",
        conexion);
    comando.Parameters.AddWithValue("dni", cliente.DNI);
    comando.Parameters.AddWithValue("nombre", cliente.Nombre);
    comando.Parameters.AddWithValue("apellidos", cliente.Apellidos);

    return await comando.ExecuteNonQueryAsync();
}
```

#### Decisiones de diseño

- **Consultas parametrizadas** (`@dni`, `@nombre`...): los valores escritos por el usuario se envían aparte de la sentencia SQL, nunca concatenados. Así se evita la **inyección SQL**.
- **Métodos asíncronos** (`async`/`await`): las consultas viajan por Internet hasta Aiven y tardan unos cientos de milisegundos. Con métodos asíncronos la ventana no se congela mientras se espera la respuesta.
- **`await using`**: cada método abre la conexión y la cierra automáticamente al terminar, aunque haya un error. Npgsql reutiliza las conexiones internamente (*connection pooling*), así que abrir una por operación no penaliza el rendimiento.
- **Identificadores entre comillas** (`"ClientesJRR"`, `"DNI"`...): la tabla y las columnas se crearon con mayúsculas y comillas (apartado 3), por lo que hay que nombrarlas igual en el código.
- **`Trim()` en el DNI**: la columna es `CHAR(9)` (`bpchar`), que rellena con espacios. Se recortan por seguridad.

### 4.4 Diseño del formulario

El formulario que crea la plantilla se llama `Form1`. Para que el nombre sea descriptivo se renombra a **`FrmGestionClientes`** (prefijo `Frm` de formulario): en el Explorador de soluciones, clic derecho en `Form1.cs` → **Cambiar nombre** → `FrmGestionClientes.cs`. Visual Studio pregunta si quiere cambiar también el nombre de la clase y de todas sus referencias; se responde **Sí**, y así se actualizan `FrmGestionClientes.Designer.cs` y `Program.cs` (`Application.Run(new FrmGestionClientes())`).

El formulario muestra el contenido de la tabla y permite gestionarlo. Su diseño está en `FrmGestionClientes.Designer.cs` y se puede editar desde el diseñador visual de Visual Studio.

| Control | Nombre | Función |
|---|---|---|
| `DataGridView` | `dgvClientes` | Muestra los clientes de la base de datos en forma de tabla. Es de solo lectura y selecciona filas completas. |
| `GroupBox` | `grpCliente` | Agrupa los campos de edición, con el título "Datos del cliente". |
| `TextBox` | `txtDni` | DNI. Admite como máximo 9 caracteres y pasa a mayúsculas automáticamente. |
| `TextBox` | `txtNombre` | Nombre, como máximo 20 caracteres (igual que la columna). |
| `TextBox` | `txtApellidos` | Apellidos, como máximo 40 caracteres (igual que la columna). |
| `Button` | `btnCargar` | Vuelve a cargar los clientes desde Aiven. |
| `Button` | `btnAnadir` | Inserta un cliente nuevo. |
| `Button` | `btnModificar` | Modifica el nombre y los apellidos del cliente con ese DNI. |
| `Button` | `btnEliminar` | Elimina el cliente, pidiendo confirmación antes. |
| `Button` | `btnLimpiar` | Vacía los campos. |
| `StatusStrip` | `stsEstado` / `lblEstado` | Barra de estado con el resultado de la conexión y de cada operación. |

`[📸 T4_04_diseno_formulario.png]`

### 4.5 Lógica del formulario

El código de `FrmGestionClientes.cs` no contiene SQL: usa siempre los métodos de `GestorClientesBD` (apartado 4.3).

- **Al abrir la ventana** (`FrmGestionClientes_Load`) se prueba la conexión con `ProbarConexionAsync()`, se cargan los clientes con `ObtenerClientesAsync()` y se muestran en el `DataGridView` asignando la lista a su propiedad `DataSource`. Las columnas se generan solas a partir de las propiedades de la clase `Cliente`.
- **Al seleccionar una fila** se rellenan los campos con los datos de ese cliente.
- **Añadir y Modificar** validan antes los datos: el DNI debe tener 8 números y una letra, y el nombre y los apellidos son obligatorios. Así se aplican en la interfaz las mismas reglas que impone la tabla.
- **Eliminar** pide confirmación antes de borrar.
- **Tratamiento de errores:** todas las operaciones pasan por el método `EjecutarAsync`, que mientras se espera la respuesta de Aiven muestra el cursor de espera y desactiva los botones, y que captura los errores para mostrarlos en un mensaje en lugar de cerrar la aplicación. Los errores de PostgreSQL se identifican por su código `SqlState`: `23505` (*unique violation*, DNI repetido) y `23514` (*check violation*, formato de DNI no válido).

### 4.6 Ejecución y pruebas

Al ejecutar la aplicación (`F5`), la ventana se conecta con el servidor remoto de Aiven y muestra el contenido de la tabla `ClientesJRR`: los 6 clientes insertados en el apartado 3.3. La barra de estado confirma la conexión: *"Conectado: PostgreSQL 18.7 - BD GClientesJRR - 6 clientes"*. Al seleccionar una fila, sus datos aparecen en los campos de la derecha.

`[📸 T4_05_aplicacion_funcionando.png]`

**Problema encontrado:** en la primera ejecución los títulos de las columnas salían cortados. La cabecera del `DataGridView` tiene por defecto una altura fija (23 píxeles), insuficiente cuando Windows usa una escala de pantalla mayor del 100 %. Se soluciona en el diseñador: en la ventana **Propiedades** de `dgvClientes` se cambia **`ColumnHeadersHeightSizeMode`** a **`AutoSize`**, para que la altura se ajuste al texto.

**Prueba de inserción:** para comprobar que la API también escribe en la base de datos remota, se pulsa **Limpiar**, se introduce un cliente nuevo con los datos del alumno (DNI ficticio `20202020W`) y se pulsa **Añadir**. La aplicación ejecuta `InsertarClienteAsync()`, vuelve a cargar la tabla desde Aiven y muestra **7 clientes**, con el nuevo ordenado por apellidos. La barra de estado confirma *"Cliente 20202020W añadido"*.

`[📸 T4_06_prueba_insercion.png]`

**Limitación:** la aplicación (igual que la restricción `CHECK` de la tabla) valida solo el **formato** del DNI (8 números y una letra), no que la letra de control sea la correcta. Una posible mejora sería calcular la letra (resto de dividir el número entre 23) y compararla.

---

## Webgrafía

- Aiven for PostgreSQL: https://aiven.io/postgresql
- Consola de Aiven: https://console.aiven.io
- Documentación de Aiven para PostgreSQL: https://aiven.io/docs/products/postgresql
- DBeaver Community: https://dbeaver.io
- Descarga de DBeaver: https://dbeaver.io/download/
- pgAdmin: https://www.pgadmin.org
- Beekeeper Studio: https://www.beekeeperstudio.io
- Documentación oficial de PostgreSQL: https://www.postgresql.org/docs/
