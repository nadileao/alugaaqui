require('dotenv').config({ quiet: true });
const { aplicarSchema } = require('../db/iniciar');

aplicarSchema()
  .then((criou) => console.log(criou ? 'Banco pronto: tabelas e categorias criadas.' : 'As tabelas já existem. Nada a fazer.'))
  .catch((erro) => {
    console.error('Não foi possível preparar o banco:', erro.message);
    process.exit(1);
  });