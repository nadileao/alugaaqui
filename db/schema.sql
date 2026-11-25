CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  senha_hash VARCHAR(255) NOT NULL,
  contato VARCHAR(100) NOT NULL
);

CREATE TABLE categorias (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE itens (
  id SERIAL PRIMARY KEY,
  usuario_id INT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  categoria_id INT NOT NULL REFERENCES categorias(id),
  nome VARCHAR(100) NOT NULL,
  descricao TEXT,
  preco NUMERIC(10,2) NOT NULL,
  foto VARCHAR(255)
);

CREATE TABLE disponibilidades (
  id SERIAL PRIMARY KEY,
  item_id INT NOT NULL REFERENCES itens(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  hora_inicio TIME,
  hora_fim TIME,
  status VARCHAR(10) NOT NULL DEFAULT 'livre'
    CHECK (status IN ('livre', 'reservado'))
);

INSERT INTO categorias (nome) VALUES
('Quadra'),
('Chácara'),
('Espaço para eventos'),
('Moto'),
('Bicicleta'),
('Roupas'),
('Outros');