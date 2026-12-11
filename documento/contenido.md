# Introducción

En este documento recojo cómo he instalado, configurado y probado un servidor de base de datos **PostgreSQL** remoto, alojado en la capa gratuita de **Aiven for PostgreSQL**. He seguido el camino de los datos, desde el servidor en la nube hasta una aplicación de escritorio que los consulta y los modifica:

1. **Instalación de la instancia** del SGBD en Aiven y primer intento de conexión sin configurar.
2. **Conexión con un cliente** gráfico: elección, instalación y configuración de DBeaver.
3. **Creación de la base de datos** `GClientesJRR`, de la tabla `ClientesJRR` y de los clientes de prueba.
4. **Creación de la aplicación** `GestionClientesJRR` en C#, con su API de acceso a la base de datos.

Como pide el enunciado, los objetos que he creado llevan mis iniciales (JRR). En cada apartado describo los pasos que he seguido, los problemas que me he encontrado y cómo los he resuelto.

## Entorno utilizado

| Elemento | Herramienta | Versión |
|---|---|---|
| Servidor de base de datos | Aiven for PostgreSQL, plan Free | PostgreSQL 18.7 |
| Cliente de base de datos | DBeaver Community | 26.3.0 |
| Controlador del cliente | PostgreSQL JDBC Driver | 42.7.14 |
| Entorno de desarrollo | Visual Studio Community 2026 | 18 |
| Plataforma de la aplicación | .NET con Windows Forms | 10.0 |
| Componente de acceso a datos | Npgsql | 11.0.0 |

# 1. Instalación de la instancia del SGBD PostgreSQL en Aiven

## 1.1 Creación de la instancia

Para el servidor de base de datos he usado **Aiven for PostgreSQL**, un servicio en la nube que ofrece instancias de PostgreSQL gestionadas. Su capa gratuita me permite crear un servidor remoto sin coste y sin tarjeta de crédito.

Desde la consola de Aiven (https://console.aiven.io) pulso **Create service**, elijo **PostgreSQL** y configuro el servicio con estas opciones:

- **Service tier: Free.** Es gratuito para siempre, pero el servicio se apaga solo si no se usa y no permite integraciones ni *connection pooling*.
- **Cloud: Europe.** En el plan gratuito solo puedo elegir el continente; el proveedor y la región concreta solo se eligen en el plan *Professional*.
- **Plan: Free-1-1gb**, con 1 máquina virtual, 1 CPU, 1 GB de RAM y 1 GB de almacenamiento.
- **Nombre del servicio: `pg-juanrr`.** No se puede cambiar después de crearlo.
- **Versión: PostgreSQL 18.** Viene fijada en el plan gratuito.
- **Precio mensual:** gratuito.

[FIG T1_01_configuracion_servicio.png | Configuración del servicio PostgreSQL en el plan Free de Aiven]

Al pulsar **Create service**, la instancia tarda unos minutos en desplegarse. Cuando termina aparece el mensaje *Your service is READY!* y el estado pasa a **Running**. En el apartado *Connection information* tengo los parámetros de conexión:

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

Aiven también ofrece una **Service URI** que reúne todos los parámetros en una sola cadena:

```text
postgres://avnadmin:<password>@<host>:12446/defaultdb?sslmode=require
```

[FIG T1_02_datos_instancia.png | Servicio en ejecución y parámetros de conexión]

Más abajo, en la misma página del servicio, compruebo otros detalles de la instancia:

- **Service plan usage:** uso de memoria (63 %) y de almacenamiento (2,2 % de 1 GB) en la última hora.
- **Backups and forking:** al arrancar se hace una copia de seguridad inicial para recuperación ante desastres.
- **Maintenance:** versión PostgreSQL 18.7, con fin de soporte (*End of life*) el 7 de noviembre de 2030. Las tareas de mantenimiento se hacen los domingos a partir de las 05:53 UTC.
- **Cloud and network:** Aiven me ha asignado el proveedor **DigitalOcean** en la región **ams** (Ámsterdam), con despliegue en **Internet pública**.
- **Read replica:** las réplicas de lectura no están disponibles en el plan gratuito.

[FIG T1_03_detalles_instancia.png | Detalles de la instancia: uso, copias de seguridad, mantenimiento y red]

:::nota Lista de IP permitidas
La lista de IP permitidas (*IP address allowlist*) está en **Open to all**: acepta conexiones desde cualquier dirección IP, así que no tengo que configurar nada en la instancia para conectarme desde el cliente. Aiven lo marca con un aviso, porque en un entorno real conviene limitarla a las IP desde las que se va a trabajar.
:::

## 1.2 Conexión con el cliente sin configurar

En este apartado intento conectarme al servidor con el cliente que elijo en el punto 2 (**DBeaver**) sin ajustar la configuración: indico solo el host del servidor y dejo los valores por defecto del controlador.

Creo una conexión nueva (icono del enchufe con «+» → **PostgreSQL** → *Siguiente*) y solo relleno el campo **Servidor** con el host de Aiven. El resto lo dejo por defecto:

- Puerto: `5432`
- Base de datos: `postgres`
- Usuario: `postgres`
- Contraseña: vacía

[FIG T1_04_conexion_sin_configurar.png | Nueva conexión en DBeaver indicando solo el host]

Al pulsar **Probar conexión...** por primera vez, DBeaver me avisa de que faltan los archivos del **controlador JDBC de PostgreSQL** y me ofrece descargarlos. Acepto y se descargan solos desde el repositorio de Maven. Este paso solo hace falta la primera vez que me conecto a un SGBD de este tipo.

### Problemas encontrados

:::problema Problema 1: tiempo de espera agotado
- **Error:** `Connection attempt timed out`
- **Causa:** DBeaver usa el puerto por defecto de PostgreSQL (`5432`), pero Aiven no lo usa: cada servicio tiene un puerto propio, en mi caso `12446`. El servidor no responde en el 5432 y la conexión agota el tiempo de espera.
- **Solución:** indico el puerto que muestra Aiven en *Connection information* (`12446`).
:::

[FIG T1_05_error_timeout.png | Tiempo de espera agotado al usar el puerto 5432]

:::problema Problema 2: autenticación SCRAM sin contraseña
- **Error:** `The server requested SCRAM-based authentication, but no password was provided`
- **Causa:** con el puerto correcto el servidor ya responde, pero exige autenticación **SCRAM-SHA-256** (el método de contraseña cifrada que usa PostgreSQL por defecto) y no he enviado contraseña. Además, el usuario por defecto `postgres` no es el que crea Aiven.
- **Solución:** uso las credenciales que indica Aiven en *Connection information*: usuario `avnadmin` y su contraseña.
:::

[FIG T1_06_error_autenticacion.png | El servidor exige autenticación SCRAM]

:::problema Problema 3: la base de datos no existe
- **Error:** `FATAL: database "postgres" does not exist`
- **Causa:** las credenciales ya son correctas y el servidor acepta la autenticación, pero DBeaver intenta abrir la base de datos por defecto de PostgreSQL (`postgres`). En Aiven no existe: la base de datos inicial se llama **`defaultdb`**.
- **Solución:** indico `defaultdb` en el campo *Base de datos*.
:::

[FIG T1_07_error_base_datos.png | La base de datos postgres no existe en Aiven]

### Resultado

Con el puerto `12446`, el usuario `avnadmin`, su contraseña y la base de datos `defaultdb`, la conexión funciona (1572 ms). El servidor responde con **PostgreSQL 18.7** sobre Linux x86_64 y DBeaver usa el controlador **PostgreSQL JDBC Driver 42.7.14**.

[FIG T1_08_conexion_correcta.png | Conexión correcta con los parámetros de Aiven]

:::nota Conclusión
De los parámetros por defecto del cliente, tres no coinciden con los de Aiven: el **puerto**, las **credenciales** y la **base de datos**. Hay que tomarlos siempre del apartado *Connection information* del servicio.
:::

:::nota Nota sobre SSL
Aunque Aiven exige SSL (`sslmode=require`), la conexión funciona sin configurarlo porque el controlador JDBC usa por defecto `sslmode=prefer`, que cifra la conexión si el servidor lo admite pero **no verifica el certificado** del servidor.
:::

# 2. Conexión con el cliente

## 2.1 Investigación de aplicaciones cliente gratuitas

He comparado varias aplicaciones gratuitas para conectarse a PostgreSQL y gestionar sus bases de datos, parecidas a MySQL Workbench:

| Cliente | Tipo | Características |
|---|---|---|
| **DBeaver Community** | Escritorio (Windows, macOS, Linux) | Gratuito y de código abierto. Admite muchos SGBD (PostgreSQL, MySQL, Oracle, SQLite...). Incluye editor SQL, diagramas ER y exportación de datos. Es el más parecido a Workbench. |
| **pgAdmin 4** | Escritorio y web | Cliente oficial de PostgreSQL. Muy completo para la administración, pero solo sirve para PostgreSQL. |
| **Beekeeper Studio** | Escritorio | Interfaz sencilla y moderna. La versión gratuita tiene funciones limitadas. |
| **Editor SQL de Aiven** | Online | Viene integrado en la consola de Aiven. Permite lanzar consultas sin instalar nada, pero es muy básico. |

He elegido **DBeaver Community** porque es gratuito, multiplataforma, admite varios SGBD y su interfaz se parece a la de MySQL Workbench, que ya conozco.

## 2.2 Instalación de DBeaver

DBeaver Community no necesita registro. Lo he instalado como cualquier aplicación de escritorio:

1. Descargo el instalador de **DBeaver Community** para Windows desde su página oficial (https://dbeaver.io/download/).
2. Ejecuto el instalador y dejo las opciones por defecto.
3. La primera vez que lo abro, DBeaver pregunta si quiero crear una base de datos de ejemplo. Respondo que no.

## 2.3 Aspectos principales de la interfaz

[FIG T2_01_interfaz_dbeaver.png | Ventana principal de DBeaver Community]

- **Barra de menús y barra de herramientas** (arriba). Desde ahí creo conexiones (icono del enchufe con «+»), abro el editor SQL y confirmo o deshago transacciones.
- **Navegador de conexiones** (panel izquierdo). Muestra en árbol las conexiones, bases de datos, esquemas, tablas y demás objetos.
- **Área de edición** (centro). Ahí se abren el editor SQL, los datos de las tablas y las propiedades de los objetos.
- **Panel de ficheros y proyectos** (abajo a la izquierda). Organiza scripts, diagramas y conexiones por proyecto.
- **Panel de resultados** (debajo del editor). Muestra los resultados de las consultas en forma de tabla.
- **Chat de IA** (panel derecho). Asistente integrado que propone consultas a partir de una descripción en lenguaje natural.

## 2.4 Conexión con el servidor remoto

Con lo aprendido en el apartado 1.2, configuro la conexión definitiva con los parámetros de *Connection information* de Aiven:

| Campo en DBeaver | Valor |
|---|---|
| Servidor | `pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com` |
| Puerto | `12446` |
| Base de datos | `defaultdb` |
| Nombre de usuario | `avnadmin` |
| Contraseña | La de Aiven (la copio con el icono de copiar, sin mostrarla) |
| Nombre de conexión | `Aiven - pg-juanrr` |

Además, con el botón **+ SSH, SSL, ...** añado la pestaña **SSL** y pongo el **Modo SSL** en `require`, el mismo que indica Aiven. Así el cliente solo acepta conexiones cifradas, en lugar del `prefer` por defecto, que permitiría conectar sin cifrar si el servidor no ofreciera SSL. Los certificados son opcionales: Aiven no pide certificado de cliente, y el certificado de CA solo hace falta con los modos `verify-ca` o `verify-full`, que además comprueban la identidad del servidor.

[FIG T2_02_configuracion_ssl.png | Pestaña SSL con el modo require]

Al pulsar **Probar conexión...** con SSL en modo `require`, la conexión se establece correctamente (1175 ms) con el mismo servidor (PostgreSQL 18.7) y el mismo controlador (PostgreSQL JDBC Driver 42.7.14).

[FIG T2_03_conexion_ssl_correcta.png | Prueba de conexión correcta con SSL]

Después pulso **Finalizar**. La conexión aparece en el navegador, desde donde recorro su estructura: conexión → *Bases de Datos* → `defaultdb`.

[FIG T2_04_conexion_navegador.png | Conexión de Aiven en el navegador de DBeaver]

# 3. Creación de una base de datos

## 3.1 Creación de la base de datos GClientesJRR

:::nota Mayúsculas en los nombres
PostgreSQL pasa a minúsculas los identificadores escritos sin comillas: `GClientesJRR` se guardaría como `gclientesjrr`. Para conservar el nombre exacto que pide el enunciado, creo la base de datos, la tabla y sus columnas entre comillas dobles, por ejemplo `"GClientesJRR"`.
:::

Primero intento crear la base de datos desde el asistente de DBeaver (clic derecho en **Bases de Datos** → **Crear nueva base de datos**), y me encuentro con dos problemas.

:::problema Problema 1: modo de múltiples bases de datos desactivado
- **Error:** *No se puede crear una base de datos si el modo de múltiples bases de datos está desactivado. Active la opción «Mostrar todas las bases de datos» en la configuración de la conexión.*
- **Causa:** por defecto la conexión trabaja solo con la base de datos indicada al configurarla (`defaultdb`).
- **Solución:** clic derecho en la conexión → **Editar conexión** (`F4`) → pestaña **General** → marco **Mostrar todas las bases de datos**.
:::

:::problema Problema 2: permiso denegado sobre el tablespace
- **Error:** `SQL Error [42501]: ERROR: permission denied for tablespace pg_default`
- **Causa:** el asistente de DBeaver genera la sentencia `CREATE DATABASE` indicando de forma explícita el *tablespace* `pg_default`. En Aiven el usuario `avnadmin` no es superusuario, por seguridad del servicio gestionado, y no tiene permiso para indicar *tablespaces* de forma explícita.
- **Solución:** creo la base de datos con una sentencia SQL sin la cláusula `TABLESPACE`. Así se usa el *tablespace* por defecto sin pedir permisos especiales.
:::

[FIG T3_01_asistente_crear_bd.png | Asistente de DBeaver con el espacio de tablas pg_default, origen del error]

### Creación mediante SQL

Abro el **Editor SQL** de DBeaver (clic derecho en la conexión → *Editor SQL* → *Abrir script SQL*, o `Ctrl + ]`) y ejecuto con `Ctrl + Enter`:

```sql
CREATE DATABASE "GClientesJRR";
```

El panel *Estadísticas* confirma que la sentencia se ha ejecutado sin errores (0,37 s). El modo de transacción está en **Auto** (*auto-commit*), necesario porque `CREATE DATABASE` no se puede ejecutar dentro de una transacción.

[FIG T3_02_crear_base_datos_sql.png | Sentencia CREATE DATABASE en el editor SQL]

Al actualizar el navegador (`F5` sobre *Bases de Datos*), la nueva base de datos `GClientesJRR` aparece junto a `defaultdb` y `_aiven`. Esta última es una base de datos interna que Aiven usa para gestionar el servicio y no debo modificarla.

[FIG T3_03_base_datos_creada.png | GClientesJRR en la lista de bases de datos]

## 3.2 Creación de la tabla ClientesJRR

Selecciono `GClientesJRR` en el navegador y abro un script nuevo (`Ctrl + ]`). En la barra de herramientas aparece **`public@GClientesJRR`**, lo que confirma que el editor trabaja sobre la nueva base de datos (esquema `public`) y no sobre `defaultdb`.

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
| `Nombre` | `VARCHAR(20)` | `NOT NULL` | Nombre del cliente, de 20 caracteres como máximo. Obligatorio. |
| `Apellidos` | `VARCHAR(40)` | `NOT NULL` | Apellidos del cliente, de 40 caracteres como máximo. Obligatorio. |

La sentencia se ejecuta sin errores (0,077 s).

[FIG T3_04_crear_tabla.png | Creación de la tabla ClientesJRR]

En el navegador compruebo la estructura de la tabla en `GClientesJRR → Esquemas → public → Tablas → ClientesJRR → Columnas`. Aparecen sus tres columnas: `DNI (bpchar(9))`, `Nombre (varchar(20))` y `Apellidos (varchar(40))`. `bpchar` (*blank-padded char*) es el nombre interno de PostgreSQL para `CHAR`: rellena con espacios hasta la longitud fija.

[FIG T3_05_estructura_tabla.png | Estructura de la tabla en el navegador de DBeaver]

## 3.3 Inserción de clientes

Inserto 6 clientes de prueba (el enunciado pide al menos 5) con una sola sentencia `INSERT` de varias filas, y compruebo el resultado con un `SELECT`:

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

Como hay dos sentencias, ejecuto el script completo con **`Alt + X`** en lugar de `Ctrl + Enter`, que ejecuta solo la sentencia donde está el cursor. DBeaver muestra el resultado de cada sentencia en una pestaña: *Estadísticas 1* para el `INSERT` y *ClientesJRR 1* con los datos del `SELECT`.

[FIG T3_06_insercion_clientes.png | Inserción y consulta de los clientes de prueba]

# 4. Creación de una aplicación de prueba

## 4.1 Creación del proyecto

He desarrollado la aplicación de prueba en **C#** con **Visual Studio Community 2026**, como proyecto de tipo **Aplicación de Windows Forms** sobre **.NET 10** (versión con soporte a largo plazo). Windows Forms me permite crear interfaces de escritorio arrastrando controles y ofrece el control `DataGridView`, que muestra datos en forma de tabla.

Para que aparezca la plantilla *Aplicación de Windows Forms* hace falta la carga de trabajo **Desarrollo de escritorio de .NET**. Como no la tenía, la añado desde **Visual Studio Installer** → *Visual Studio Community 2026* → **Modificar** → *Cargas de trabajo*.

En Visual Studio: **Crear un proyecto** → **Aplicación de Windows Forms** (C#, no la variante *.NET Framework*) → nombre **`GestionClientesJRR`** → framework **.NET 10.0** → **Crear**. Se abre el diseñador con el formulario vacío `Form1`.

[FIG T4_01_proyecto_creado.png | Proyecto GestionClientesJRR recién creado]

## 4.2 Descarga, instalación e incorporación del componente Npgsql

Para que la aplicación se comunique con la base de datos remota uso **Npgsql**, el proveedor de datos ADO.NET de código abierto para PostgreSQL. Cumple la misma función que el controlador JDBC de DBeaver, pero para .NET. Proporciona las clases `NpgsqlConnection` (conexión), `NpgsqlCommand` (sentencias SQL) y `NpgsqlDataReader` (lectura de resultados).

El componente se distribuye como paquete **NuGet**, el gestor de paquetes de .NET. Visual Studio lo descarga desde el repositorio oficial **nuget.org**, lo instala y lo añade como dependencia del proyecto:

1. En el **Explorador de soluciones**, hago clic derecho sobre el proyecto `GestionClientesJRR` → **Administrar paquetes NuGet...**
2. En la pestaña **Examinar** busco `Npgsql`.
3. Selecciono el paquete **Npgsql**, con autor verificado y más de 1.000 millones de descargas. No elijo `Npgsql.EntityFrameworkCore.PostgreSQL` (para usar el ORM Entity Framework Core) ni los demás complementos (JSON, datos geográficos, telemetría...), porque mi aplicación trabaja con SQL directo.
4. Pulso **Instalar** con la última versión estable, **11.0.0**, y acepto los cambios. NuGet descarga el paquete y sus dependencias desde nuget.org.

Una vez instalado, el panel derecho muestra **Instalado: 11.0.0** y el botón *Desinstalar*. La pestaña *LÉAME* incluye un ejemplo rápido (*Quickstart*) de uso de la librería.

[FIG T4_02_nuget_npgsql.png | Paquete Npgsql 11.0.0 en el administrador de paquetes NuGet]

Para comprobar que el componente se ha **incorporado** al proyecto, despliego en el **Explorador de soluciones** `GestionClientesJRR` → **Dependencias** → **Paquetes**, donde aparece **Npgsql (11.0.0)**. Visual Studio también lo ha registrado en el archivo del proyecto (`GestionClientesJRR.csproj`) como referencia de paquete:

```xml
<PackageReference Include="Npgsql" Version="11.0.0" />
```

Así, cualquiera que abra o compile el proyecto descarga el componente automáticamente (*restauración de paquetes NuGet*), sin copiar librerías a mano.

[FIG T4_03_npgsql_instalado.png | Npgsql en las dependencias del proyecto]

## 4.3 API de gestión de la base de datos

He separado la API de acceso a datos de la interfaz en dos clases, que añado con **Proyecto → Agregar clase...**:

- **`Cliente`**: el **modelo**. Representa una fila de la tabla `ClientesJRR`, con una propiedad por columna.
- **`GestorClientesBD`**: la **API de gestión**. Agrupa todas las operaciones contra la base de datos remota. El formulario solo llama a sus métodos y nunca escribe SQL; si cambiara el SGBD, solo tendría que modificar esta clase.

El código completo de `GestorClientesBD` está en el Anexo A.

### Clase Cliente

Cada columna tiene su atributo privado y su propiedad con `get` y `set`:

```csharp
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

    // Nombre y Apellidos siguen el mismo esquema con _nombre y _apellidos
}
```

### Cadena de conexión

Configuro la conexión con los mismos parámetros que en DBeaver (apartado 2.4), pero apuntando a la base de datos `GClientesJRR`:

```csharp
// CONSTANTES
const string CADENA_CONEXION =
    "Host=pg-juanrr-juanruizramirez92-a65f.b.aivencloud.com;" +
    "Port=12446;" +
    "Database=GClientesJRR;" +
    "Username=avnadmin;" +
    "Password=********;" +
    "SSL Mode=Require";
```

`SSL Mode=Require` obliga a que la conexión vaya cifrada, como exige Aiven. No muestro la contraseña en este documento.

### Métodos de la API

| Método | Sentencia SQL | Devuelve |
|---|---|---|
| `ProbarConexionAsync()` | (abre la conexión) | Versión de PostgreSQL y base de datos conectada |
| `ObtenerClientesAsync()` | `SELECT ... ORDER BY "Apellidos", "Nombre"` | Lista de todos los clientes |
| `ObtenerClienteAsync(dni)` | `SELECT ... WHERE "DNI" = @dni` | El cliente, o `null` si no existe |
| `InsertarClienteAsync(cliente)` | `INSERT INTO "ClientesJRR" ...` | Filas insertadas |
| `ActualizarClienteAsync(cliente)` | `UPDATE "ClientesJRR" SET ... WHERE "DNI" = @dni` | Filas modificadas |
| `EliminarClienteAsync(dni)` | `DELETE FROM "ClientesJRR" WHERE "DNI" = @dni` | Filas eliminadas |

Método de lectura de todos los clientes:

```csharp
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
```

Método de inserción, con parámetros:

```csharp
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
```

### Decisiones de diseño

- **Consultas parametrizadas** (`@dni`, `@nombre`...): los valores que escribe el usuario se envían aparte de la sentencia SQL, nunca concatenados. Así evito la **inyección SQL**.
- **Métodos asíncronos** (`async`/`await`): las consultas viajan por Internet hasta Aiven y tardan unos cientos de milisegundos. Con métodos asíncronos la ventana no se congela mientras espera la respuesta.
- **`await using`**: cada método abre la conexión y la cierra automáticamente al terminar, aunque haya un error. Npgsql reutiliza las conexiones internamente (*connection pooling*), así que abrir una por operación no penaliza el rendimiento.
- **Identificadores entre comillas** (`"ClientesJRR"`, `"DNI"`...): creé la tabla y las columnas con mayúsculas y comillas (apartado 3), por lo que tengo que nombrarlas igual en el código.
- **`Trim()` en el DNI**: la columna es `CHAR(9)` (`bpchar`), que rellena con espacios. Los recorto por seguridad.

## 4.4 Diseño del formulario

El formulario que crea la plantilla se llama `Form1`. Para que el nombre sea descriptivo lo renombro a **`FrmGestionClientes`** (prefijo `Frm` de formulario): en el Explorador de soluciones, clic derecho en `Form1.cs` → **Cambiar nombre** → `FrmGestionClientes.cs`. Visual Studio pregunta si quiero cambiar también el nombre de la clase y de todas sus referencias; respondo **Sí**, y así se actualizan `FrmGestionClientes.Designer.cs` y `Program.cs`.

El formulario muestra el contenido de la tabla y permite gestionarlo. Su diseño está en `FrmGestionClientes.Designer.cs` y lo edito desde el diseñador visual de Visual Studio.

| Control | Nombre | Función |
|---|---|---|
| `DataGridView` | `dgvClientes` | Muestra los clientes de la base de datos en forma de tabla. Es de solo lectura y selecciona filas completas. |
| `GroupBox` | `grpCliente` | Agrupa los campos de edición, con el título «Datos del cliente». |
| `TextBox` | `txtDni` | DNI. Admite como máximo 9 caracteres y pasa a mayúsculas automáticamente. |
| `TextBox` | `txtNombre` | Nombre, de 20 caracteres como máximo, igual que la columna. |
| `TextBox` | `txtApellidos` | Apellidos, de 40 caracteres como máximo, igual que la columna. |
| `Button` | `btnCargar` | Vuelve a cargar los clientes desde Aiven. |
| `Button` | `btnAnadir` | Inserta un cliente nuevo. |
| `Button` | `btnModificar` | Modifica el nombre y los apellidos del cliente con ese DNI. |
| `Button` | `btnEliminar` | Elimina el cliente, pidiendo confirmación antes. |
| `Button` | `btnLimpiar` | Vacía los campos. |
| `StatusStrip` | `stsEstado` | Barra de estado (`lblEstado`) con el resultado de la conexión y de cada operación. |

[FIG T4_04_diseno_formulario.png | Formulario FrmGestionClientes en el diseñador de Visual Studio]

## 4.5 Lógica del formulario

El código de `FrmGestionClientes.cs` no contiene SQL: uso siempre los métodos de `GestorClientesBD` (apartado 4.3).

- **Al abrir la ventana** (`FrmGestionClientes_Load`) pruebo la conexión con `ProbarConexionAsync()`, cargo los clientes con `ObtenerClientesAsync()` y los muestro en el `DataGridView` asignando la lista a su propiedad `DataSource`. Las columnas se generan solas a partir de las propiedades de la clase `Cliente`.
- **Al seleccionar una fila** se rellenan los campos con los datos de ese cliente.
- **Añadir y Modificar** validan antes los datos: el DNI debe tener 8 números y una letra, y el nombre y los apellidos son obligatorios. El formato del DNI lo comprueba el método `DniValido`, que recorre el DNI carácter a carácter con las constantes `TAM_DNI` y `NUM_DIGITOS`. Así aplico en la interfaz las mismas reglas que impone la tabla.
- **Eliminar** pide confirmación antes de borrar.
- **Tratamiento de errores:** todas las operaciones pasan por el método `EjecutarAsync`. Mientras espera la respuesta de Aiven muestra el cursor de espera y desactiva los botones, y si algo falla muestra el error en un mensaje en lugar de cerrar la aplicación. Identifico los errores de PostgreSQL por su código `SqlState`: `23505` (*unique violation*, DNI repetido) y `23514` (*check violation*, formato de DNI no válido).

## 4.6 Ejecución y pruebas

Al ejecutar la aplicación (`F5`), la ventana se conecta con el servidor remoto de Aiven y muestra el contenido de la tabla `ClientesJRR`: los 6 clientes que inserté en el apartado 3.3. La barra de estado confirma la conexión: *Conectado: PostgreSQL 18.7 - BD GClientesJRR - 6 clientes*. Al seleccionar una fila, sus datos aparecen en los campos de la derecha.

[FIG T4_05_aplicacion_funcionando.png | Aplicación conectada a Aiven mostrando los clientes]

:::problema Problema: títulos de las columnas cortados
- **Síntoma:** en la primera ejecución, los títulos de las columnas de la tabla aparecían cortados por arriba.
- **Causa:** la cabecera del `DataGridView` tiene por defecto una altura fija de 23 píxeles, insuficiente cuando Windows usa una escala de pantalla mayor del 100 %.
- **Solución:** en la ventana **Propiedades** de `dgvClientes`, cambio **`ColumnHeadersHeightSizeMode`** a **`AutoSize`** para que la altura se ajuste al texto.
:::

Para comprobar que la API también escribe en la base de datos remota, pulso **Limpiar**, introduzco un cliente nuevo con mis datos (con un DNI ficticio, `20202020W`) y pulso **Añadir**. La aplicación ejecuta `InsertarClienteAsync()`, vuelve a cargar la tabla desde Aiven y muestra **7 clientes**, con el nuevo ordenado por apellidos. La barra de estado confirma *Cliente 20202020W añadido*.

[FIG T4_06_prueba_insercion.png | Prueba de inserción de un cliente nuevo desde la aplicación]

:::nota Limitación conocida
La aplicación, igual que la restricción `CHECK` de la tabla, valida solo el **formato** del DNI (8 números y una letra), no que la letra de control sea la correcta. Una posible mejora sería calcular la letra a partir del resto de dividir el número entre 23 y compararla.
:::

# Anexo A. Código fuente de la API

Código completo de la clase `GestorClientesBD`, con la contraseña oculta.

[CODIGO GestionClientesJRR/GestorClientesBD.cs]

# Webgrafía

## Aiven y PostgreSQL

- Aiven for PostgreSQL. https://aiven.io/postgresql
- Consola de Aiven. https://console.aiven.io
- Documentación de Aiven para PostgreSQL. https://aiven.io/docs/products/postgresql
- Documentación oficial de PostgreSQL. https://www.postgresql.org/docs/
- PostgreSQL: identificadores y palabras clave. https://www.postgresql.org/docs/current/sql-syntax-lexical.html
- PostgreSQL: códigos de error. https://www.postgresql.org/docs/current/errcodes-appendix.html

## Clientes de bases de datos

- DBeaver Community. https://dbeaver.io
- Descarga de DBeaver. https://dbeaver.io/download/
- pgAdmin. https://www.pgadmin.org
- Beekeeper Studio. https://www.beekeeperstudio.io

## Desarrollo de la aplicación

- Visual Studio Community. https://visualstudio.microsoft.com/vs/community/
- Documentación de Windows Forms en .NET. https://learn.microsoft.com/dotnet/desktop/winforms/
- Documentación de Npgsql. https://www.npgsql.org/doc/
- Paquete Npgsql en NuGet. https://www.nuget.org/packages/Npgsql
