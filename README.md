# 🏥 Sistema de Auditoría y Gestión de Archivos RIPS

Este repositorio contiene el código fuente de un sistema desarrollado en
**Google Apps Script** y gestionado localmente con **Clasp**.\
El propósito principal es **buscar, filtrar y descargar archivos RIPS**
de acuerdo con la normativa colombiana (resolución antigua y nueva en
formato JSON).

El sistema facilita la auditoría de datos de los rips al integrar
funcionalidades de búsqueda por palabra clave, filtros dinámicos y
descarga de resultados.\
Además, cuenta con **protección por sesión de usuario**, garantizando
seguridad en el acceso a la información.

------------------------------------------------------------------------

## 📦 Requisitos previos

-   [Node.js](https://nodejs.org/) (v14 o superior recomendado)\

-   [npm](https://www.npmjs.com/) o [yarn](https://yarnpkg.com/)\

-   [Clasp](https://github.com/google/clasp) instalado globalmente:

    ``` bash
    npm install -g @google/clasp
    ```

-   Autenticación con tu cuenta de Google:

    ``` bash
    clasp login
    ```

------------------------------------------------------------------------

## 🛠️ Estructura del proyecto

    ├── services/          # Lógica de negocio (validaciones RIPS, consultas y descargas)
    │   └── rips.gs
    │   └── UserService.gs # Manejo de sesión y seguridad de usuario
    │
    ├── ui/                # Archivos HTML, CSS y JS de la interfaz
    │   └── index.html     # Pantalla principal de consulta
    │
    ├── Code.gs            # Punto de entrada principal (controlador e integraciones)
    ├── appsscript.json    # Configuración del proyecto en Apps Script
    └── README.md

------------------------------------------------------------------------

## 🏗️ Arquitectura del sistema

El sistema está diseñado bajo una arquitectura de **capas** que integran
**Apps Script + Google Sheets + Google Drive**:

1.  **Capa de Presentación (UI Layer)**
    -   Desarrollada en `/ui/index.html` con HTML, CSS y JavaScript.\
    -   Ofrece una interfaz para:
        -   Buscar archivos RIPS por palabra clave.\
        -   Aplicar filtros dinámicos.\
        -   Visualizar datos procesados.\
    -   Invoca métodos del backend con `google.script.run`.
2.  **Capa de Servicios (Business Logic Layer)**
    -   Implementada en `/services/`.\
    -   Contiene:
        -   Funciones de validación y procesamiento de archivos RIPS
            (antigua resolución y nueva JSON).\
        -   Lógica de sesión y seguridad de usuario.\
        -   Métodos reutilizables para auditoría y control de datos.
3.  **Capa de Integración (Integration Layer)**
    -   Orquestada en `Code.gs`.\
    -   Se conecta con:
        -   **Google Sheets** → almacenamiento y consulta de datos
            auditados.\
        -   **Google Drive** → gestión y descarga de archivos RIPS.\
    -   Administra la comunicación entre UI y servicios.
4.  **Configuración y Despliegue**
    -   `appsscript.json` define permisos y servicios habilitados.\
    -   Clasp mantiene sincronización con GitHub y Apps Script.

📌 Esta infraestructura permite:\
- Controlar acceso con **sesiones de usuario**.\
- Buscar y auditar RIPS bajo **dos normativas (antigua y nueva JSON)**.\
- Consultar y exportar datos directamente desde **Google Sheets**.\
- Descargar archivos desde **Google Drive**.

------------------------------------------------------------------------

## 🌍 Entornos de trabajo

El sistema soporta dos entornos mediante implementaciones de Apps
Script:

-   **`/dev`** → Entorno de desarrollo (pruebas y cambios).\
-   **`/exec`** → Entorno de producción (estable y en uso por usuarios
    finales).

------------------------------------------------------------------------

## 🔄 Flujo de uso

1.  Usuario inicia sesión y valida acceso.\
2.  Desde la UI, realiza búsquedas y aplica filtros por palabra clave.\
3.  El backend procesa la solicitud y valida según la normativa (antigua
    o nueva).\
4.  Los resultados se guardan y consultan en **Google Sheets**.\
5.  Los archivos asociados se descargan o gestionan en **Google Drive**.

------------------------------------------------------------------------

## ⚙️ Comandos útiles

-   Subir cambios:

    ``` bash
    clasp push
    ```

-   Descargar cambios hechos en el editor online:

    ``` bash
    clasp pull
    ```

-   Crear un nuevo despliegue:

    ``` bash
    clasp deploy --description "Nueva versión auditoría RIPS"
    ```

-   Abrir el proyecto en Apps Script:

    ``` bash
    clasp open
    ```

------------------------------------------------------------------------

## 🔗 Servicios de Google usados

-   📧 Gmail API → notificaciones de validación y errores.\
-   📊 Google Sheets API → almacenamiento y consulta de datos
    procesados.\
-   📂 Google Drive API → descarga y gestión de archivos RIPS.\
-   👤 Apps Script Properties → manejo de sesión y seguridad.

------------------------------------------------------------------------

## 🖼️ Capturas de pantalla

### 🔑 Inicio de sesión

![Pantalla de seguridad](docs/images/login_rips.png)


### 📂 Gestión de archivos

![Descarga y validación de archivos RIPS](docs/images/tabla_rips.png)


------------------------------------------------------------------------

## 🚀 Despliegue

-   **Producción (`exec`)** → versión estable en uso.\
-   **Desarrollo (`dev`)** → pruebas y validaciones.

La gestión de versiones se realiza con **Clasp + GitHub**, mientras que
los entornos se manejan en **Apps Script Implementations**.

------------------------------------------------------------------------

## 📖 Documentación oficial

-   [Clasp](https://github.com/google/clasp)\
-   [Apps Script](https://developers.google.com/apps-script)\
-   [Google Drive API](https://developers.google.com/drive)\
-   [Google Sheets API](https://developers.google.com/sheets)\
-   [Normativa RIPS (Resolución Colombia)](https://www.minsalud.gov.co/)

------------------------------------------------------------------------
