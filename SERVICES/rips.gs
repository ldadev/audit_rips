/************************************************************
 * 🔹 Configuración base
 ************************************************************/
const SERVICE_MAP = {
  'usuarios': 'US',
  'consultas': 'AC',
  'procedimientos': 'AP',
  'urgencias': 'UR',
  'hospitalizacion': 'HO',
  'medicamentos': 'ME',
  'otrosServicios': 'OS'
};

const RIPS_FILES = {
  "AC": ["nf","cpss","tiu","nius","fc","na","cc","fdc","ce","cdp","cdr_1","cdr_2","cdr_3","tdp","vc","vcm","vnp"],
  "AF": ["cpss","rs","ti","ni","nf","fef","fi","ff","cea","nea","nc","pb","np","vtpc","vc","vtd","vnpec"],
  "AP": ["nf","cpss","tiu","nius","fep","na","cp","arp","fp","pa","dp","dr","cmpcion","fraq","vp"],
  "AM": ["nf","cpss","tiu","nius","na","cme","tp","ngm","ffca","cm","umm","nus","vum","vtm"],
  "AD": ["nf","cpss","cdc","cdad","vu","vtc"],
  "AH": ["nf","cpss","tiu","nius","vii","feiui","heiui","na","ce","dpi","dpe","dr_1","dr_2","dr_3","ddc","es","dcbm","feeui","heui"],
  "AT": ["nf","cdpss","tiu","nius","na","ts","cs","ns","cantidad","vumi","vtmi"]
};

/************************************************************
 * 🔹 Utilidades de ID/Carpetas
 ************************************************************/
function extractFolderId(input) {
  if (!input) throw new Error("ID/URL vacío.");
  const s = String(input).trim();

  // Priorizar patrones de carpeta
  let m = s.match(/\/folders\/([-\w]{10,})/);
  if (m) return m[1];

  // Enlaces con ?id=
  m = s.match(/[?&]id=([-\w]{10,})/);
  if (m) return m[1];

  // Cualquier token largo (último recurso)
  m = s.match(/[-\w]{25,}/);
  if (m) return m[0];

  // Si no matchea, devolver tal cual
  return s;
}

// Obtiene carpeta o lanza un error claro (detecta si es archivo)
function ensureFolder(idOrUrl) {
  const cleanId = extractFolderId(idOrUrl);
  try {
    const folder = DriveApp.getFolderById(cleanId);
    folder.getName(); // fuerza validación
    return folder;
  } catch (e) {
    try {
      const file = DriveApp.getFileById(cleanId);
      throw new Error("❌ Ese ID corresponde a un archivo, no a una carpeta: " + file.getName());
    } catch (_ignored) {
      throw new Error("❌ No se pudo abrir carpeta con ID: " + cleanId + ". Detalle: " + e);
    }
  }
}

/************************************************************
 * 🔹 Recorrer Drive
 ************************************************************/
function getTxtJsonFilesRecursively(folderInput) {
  const result = [];
  const folderId = extractFolderId(folderInput);
  const folder = DriveApp.getFolderById(folderId);

  function walk(folder) {
    const files = folder.getFiles();
    while (files.hasNext()) {
      const file = files.next();
      const name = file.getName().toLowerCase();
      if (name.endsWith(".txt") || name.endsWith(".json")) {
        result.push(file);
      }
    }
    const subfolders = folder.getFolders();
    while (subfolders.hasNext()) {
      walk(subfolders.next());
    }
  }
  walk(folder);
  return result;
}

/************************************************************
 * 🔹 CSV helper
 ************************************************************/
function toCsvString(arrayOfArrays) {
  return arrayOfArrays.map(row => row.map(cell => {
    let v = cell == null ? "" : String(cell);
    v = v.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    if (/[",\n]/.test(v)) v = '"' + v.replace(/"/g, '""') + '"';
    return v;
  }).join(",")).join("\n");
}

function saveAsCsv(filename, rows, folderIdOrUrl) {
  if (!rows || rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const data = [headers].concat(rows.map(r => headers.map(h => r[h] ?? "")));
  const csv = toCsvString(data);
  const outFolder = ensureFolder(folderIdOrUrl);
  outFolder.createFile(filename, csv, MimeType.CSV);
}

/************************************************************
 * 🔹 Procesamiento JSON
 ************************************************************/
function processJsonFile(file) {
  const content = file.getBlob().getDataAsString("UTF-8");
  const data = JSON.parse(content);
  const outputs = [];

  const invoiceMetadata = {
    numDocumentoIdObligado: data.numDocumentoIdObligado || "0",
    numFactura: data.numFactura || "0",
    tipoNota: data.tipoNota || "0",
    numNota: data.numNota || "0",
  };

  (data.usuarios || []).forEach(user => {
    const patientMetadata = {
      tipoDocumentoIdentificacion_paciente: user.tipoDocumentoIdentificacion || "0",
      numDocumentoIdentificacion_paciente: user.numDocumentoIdentificacion || "0",
      tipoUsuario_paciente: user.tipoUsuario || "0",
      fechaNacimiento_paciente: user.fechaNacimiento || "0",
      codSexo_paciente: user.codSexo || "0",
      codPaisResidencia_paciente: user.codPaisResidencia || "0",
      codMunicipioResidencia_paciente: user.codMunicipioResidencia || "0",
      codZonaTerritorialResidencia_paciente: user.codZonaTerritorialResidencia || "0",
      incapacidad_paciente: user.incapacidad || "0",
      consecutivo_paciente: user.consecutivo || "0",
      codPaisOrigen_paciente: user.codPaisOrigen || "0",
    };

    if (user.servicios) {
      for (const [serviceType, serviceList] of Object.entries(user.servicios)) {
        if (SERVICE_MAP[serviceType]) {
          const code = SERVICE_MAP[serviceType];
          const rows = Array.isArray(serviceList) ? serviceList : [serviceList];
          rows.forEach(row => {
            if (row && typeof row === "object") {
              outputs.push({
                service: code,
                ...invoiceMetadata,
                ...patientMetadata,
                ...row
              });
            }
          });
        }
      }
    }
  });

  return outputs;
}

/************************************************************
 * 🔹 Procesamiento TXT
 ************************************************************/
function processTxtFile(file) {
  const content = file.getBlob().getDataAsString("ISO-8859-1");
  const lines = Utilities.parseCsv(content, ",");
  const name = file.getName().toUpperCase();
  const outputs = [];

  for (const ripCode in RIPS_FILES) {
    if (name.includes(ripCode)) {
      const headers = RIPS_FILES[ripCode];
      for (let i = 0; i < lines.length; i++) {
        const row = lines[i];
        if (row.length !== headers.length) continue;
        const obj = {};
        for (let j = 0; j < headers.length; j++) {
          obj[headers[j]] = row[j] || "";
        }
        outputs.push({ service: ripCode, ...obj });
      }
    }
  }
  return outputs;
}

/************************************************************
 * 🔹 Orquestador para varias carpetas
 ************************************************************/
function processRipsFromMultipleDrives(sourceFolders, outputFolderIdOrUrl) {
  let files = [];
  sourceFolders.forEach(folderIdOrUrl => {
    files = files.concat(getTxtJsonFilesRecursively(folderIdOrUrl));
  });

  const outputs = {};
  files.forEach(file => {
    const lower = file.getName().toLowerCase();
    const rows = lower.endsWith(".json") ? processJsonFile(file)
               : lower.endsWith(".txt")   ? processTxtFile(file)
               : [];
    rows.forEach(r => {
      outputs[r.service] = outputs[r.service] || [];
      outputs[r.service].push(r);
    });
  });

  for (const [service, rows] of Object.entries(outputs)) {
    saveAsCsv(`RIPS_${service}.csv`, rows, outputFolderIdOrUrl);
  }

  Logger.log("✅ Procesamiento RIPS desde múltiples carpetas completado.");
}

/************************************************************
 * 🔹 Tests
 ************************************************************/
function testProcessRipsMulti() {
  const sources = [
    "https://drive.google.com/drive/folders/1JJ85lK9WolkS9IY7Fzutu3MJ9rK1xh7O?usp=drive_link",
    "https://drive.google.com/drive/folders/164H2fjtQ5kDG_GHFmp9JjM8D_C-cKCvr?usp=drive_link"
  ];
  const outputFolderId = "1suffbUOsutoK2KWecy-ttsgMyICpl2xs";
  processRipsFromMultipleDrives(sources, outputFolderId);
}

function testIds() {
  const source = "https://drive.google.com/drive/folders/1keoePdAKifp9h_78F7E8SiHAB3JWMden?usp=drive_link";
  const f = ensureFolder(source);
  Logger.log("OK carpeta origen: " + f.getName());
}

function testProcessRips() {
  const sourceFolderId = "https://drive.google.com/drive/folders/1bpV68NhE9xBc1GmmbmntsR3acrE0Rz-o?usp=drive_link";
  const outputFolderId = "1suffbUOsutoK2KWecy-ttsgMyICpl2xs";
  processRipsFromDrive(sourceFolderId, outputFolderId);
}

/************************************************************
 * 🔹 Utilidades CSV (paginado + búsqueda)
 ************************************************************/

// Trae los datos de un CSV paginados
function getCsvDataPaginated(fileId, page, pageSize) {
  const file = DriveApp.getFileById(fileId);
  const content = file.getBlob().getDataAsString("UTF-8");
  const rows = Utilities.parseCsv(content, ",");

  // 🔹 Limpiar BOM y espacios extra en headers
  let headers = rows[0].map(h => h.replace(/^\uFEFF/, "").trim());
  const dataRows = rows.slice(1); // Solo los datos, sin encabezado

  const start = (page - 1) * pageSize;
  const end = start + pageSize;

  return {
    total: dataRows.length,
    headers: headers,
    data: dataRows.slice(start, end) // Slice correcto para la página
  };
}

// Buscar un criterio en cualquier columna del CSV
function buscarRegistroRips(fileId, criterio) {
  const file = DriveApp.getFileById(fileId);
  const csvContent = file.getBlob().getDataAsString("UTF-8");
  const rows = Utilities.parseCsv(csvContent);

  // 🔹 Limpiar BOM y espacios extra en headers
  let headers = rows[0].map(h => h.replace(/^\uFEFF/, "").trim());
  const data = rows.slice(1);

  const filtrados = data.filter(r =>
    r.some(celda => celda && celda.toString().includes(criterio))
  );

  return { headers, data: filtrados };
}

/************************************************************
 * 🔹 Funciones de prueba para HTML (opcional)
 ************************************************************/

// Lista todos los archivos de prueba (puedes usar esto para debug)
function listarArchivosDrive() {
  const files = DriveApp.getFiles();
  const lista = [];
  while (files.hasNext()) {
    const f = files.next();
    lista.push({ name: f.getName(), id: f.getId() });
  }
  return lista;
}


/************************************************************
 * 🔹 Descarga de archivos
 ************************************************************/

// Devuelve la URL de descarga directa del archivo completo
function getDownloadUrl(fileId) {
  const file = DriveApp.getFileById(fileId);
  return {
    nombre: file.getName(),
    url: "https://drive.google.com/uc?export=download&id=" + fileId
  };
}

// Genera un CSV filtrado con un criterio de búsqueda
function generarCsvFiltrado(fileId, criterio) {
  const file = DriveApp.getFileById(fileId);
  const contenido = file.getBlob().getDataAsString("UTF-8");
  const lineas = contenido.split("\n");

  const headers = lineas[0];
  const filtradas = lineas.filter((linea, i) => {
    if (i === 0) return true; // mantener encabezados
    return linea.includes(criterio);
  });

  const nuevoCsv = filtradas.join("\n");
  const blob = Utilities.newBlob(nuevoCsv, "text/csv", "RIPS_filtrado.csv");
  const nuevoFile = DriveApp.createFile(blob);
  nuevoFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);

  return {
    nombre: nuevoFile.getName(),
    url: "https://drive.google.com/uc?export=download&id=" + nuevoFile.getId()
  };
}


