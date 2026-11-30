const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

// Diretório físico onde os arquivos enviados serão armazenados.
const uploadDirectory = path.resolve(__dirname, '..', 'uploads');

// Tipos MIME aceitos e suas respectivas extensões no disco.
const imageTypes = {
  'image/gif': '.gif',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

// Configuração do destino e do nome dos arquivos enviados pelo Multer.
const storage = multer.diskStorage({
  destination(req, file, callback) {
    // Cria o diretório caso ele ainda não exista.
    fs.mkdir(uploadDirectory, { recursive: true }, (error) => {
      callback(error, uploadDirectory);
    });
  },
  filename(req, file, callback) {
    // Gera um identificador único e preserva a extensão correta da imagem.
    callback(null, `${crypto.randomUUID()}${imageTypes[file.mimetype]}`);
  },
});

// Middleware responsável por receber, validar e armazenar uma única imagem.
const upload = multer({
  storage,
  // Limita o tamanho a 5 MB e permite apenas um arquivo por requisição.
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    // Rejeita arquivos cujo tipo MIME não esteja na lista de imagens permitidas.
    if (!Object.prototype.hasOwnProperty.call(imageTypes, file.mimetype)) {
      const error = new Error('Formato de imagem inválido. Use JPG, PNG, GIF ou WEBP.');
      error.status = 400;
      return callback(error);
    }

    return callback(null, true);
  },
});

module.exports = { upload, uploadDirectory };
