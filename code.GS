function doGet() {
  return HtmlService.createTemplateFromFile('index').evaluate()
      .setTitle('Sistema de Auditoría')
      .setSandboxMode(HtmlService.SandboxMode.IFRAME);
}

function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

