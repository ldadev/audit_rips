//Manejo de permisos, usuarios autorizados

function autenticarCorreoContrasena(correo, contrasena) {
  const SPREADSHEET_ID = '1SnemDyjFtRnKg7GYkfhs_t8nlHabqT3hnM0c1JDs30U';
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName("Usuarios");
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues(); // +1 columna para contraseña

  const correoNormalizado = correo.trim().toLowerCase();

  for (let i = 0; i < data.length; i++) {
    const fila = data[i];
    const correoFila = (fila[0] || '').toString().trim().toLowerCase();
    const contrasenaFila = (fila[4] || '').toString(); // columna E

    if (correoFila === correoNormalizado && contrasenaFila === contrasena) {
      const reportes = (fila[1] || '').toString().split(',').map(r => r.trim().toUpperCase());
      const modulos = (fila[2] || '').toString().split(',').map(m => m.trim().toUpperCase());
      const nombreUsuario = fila[3] || '';

      return {
        success: true,
        nombre: nombreUsuario,
        reportes: reportes,
        modulos: modulos
      };
    }
  }

  return { success: false, message: "Correo o contraseña incorrectos" };
}
