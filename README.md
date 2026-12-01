# AlugaAqui

Plataforma web de divulgação e agenda de disponibilidade para aluguel de espaços e objetos (quadras, chácaras, espaços para eventos, motos, bicicletas, roupas e outros).

Proprietários se cadastram, publicam seus itens e mantêm a agenda de datas e horários livres ou reservados. Clientes consultam tudo sem cadastro e entram em contato direto pelo WhatsApp ou Instagram. Pagamento online e reserva automática ficam fora do escopo.

Trabalho da disciplina de Programação Web — Engenharia de Software, UFAM/ICET.

## Tecnologias

- Front-end: HTML5, CSS3 e JavaScript (Fetch API)
- Back-end: Node.js com Express
- Banco de dados: PostgreSQL
- Upload de fotos: Multer
- Segurança: bcrypt (hash de senha) e express-session (login)

## Pré-requisitos

- Node.js (versão LTS)
- PostgreSQL com pgAdmin
- Git

## Como executar

1. Clone o repositório e entre na pasta:
   ```bash
   git clone <link-do-repositorio>
   cd alugaaqui
   ```
2. Instale as dependências:
   ```bash
   npm install
   ```
   No PowerShell, se aparecer erro de "execução de scripts desabilitada", rode `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` ou use `npm.cmd install`.
3. Crie o banco `alugaaqui` no pgAdmin e execute o conteúdo de `db/schema.sql` no Query Tool (cria as tabelas e as categorias iniciais).
4. Copie `.env.example` para `.env` e preencha a senha do seu PostgreSQL em `DB_PASSWORD`.
5. Inicie o servidor:
   ```bash
   node server.js
   ```
6. Abra `http://localhost:3000`.

Para conferir a conexão com o banco: `http://localhost:3000/api/teste` deve responder `{"ok":true,"categorias":"7"}`.

## Estrutura de pastas

```
alugaaqui/
├── db/
│   ├── pool.js           conexão com o PostgreSQL
│   └── schema.sql        script de criação do banco
├── middlewares/
│   └── auth.js           exige login nas rotas do proprietário
├── routes/
│   ├── auth.js           cadastro, login, logout e sessão
│   ├── categorias.js     listagem de categorias
│   ├── itens.js          CRUD de itens e upload de foto
│   └── disponibilidades.js   agenda de cada item
├── public/               front-end
│   ├── index.html        lista pública com filtro e busca
│   ├── item.html         detalhes, agenda e contato
│   ├── cadastro.html     cadastro de proprietário
│   ├── login.html        login
│   ├── painel.html       painel do proprietário
│   ├── css/style.css
│   └── js/               scripts de cada página
├── uploads/              fotos enviadas
├── server.js             configuração e inicialização do servidor
└── .env.example          modelo das variáveis de ambiente
```

## Rotas da API

| Método | URL | Descrição | Acesso |
|---|---|---|---|
| POST | `/api/usuarios` | Cadastrar proprietário | Público |
| POST | `/api/login` | Login | Público |
| POST | `/api/logout` | Logout | Logado |
| GET | `/api/sessao` | Verifica se há usuário logado | Público |
| GET | `/api/categorias` | Listar categorias | Público |
| GET | `/api/itens?categoria=&busca=` | Listar itens | Público |
| GET | `/api/itens/:id` | Detalhes de um item | Público |
| GET | `/api/itens/meus` | Itens do proprietário logado | Logado |
| POST | `/api/itens` | Criar item (multipart, com foto) | Logado |
| PUT | `/api/itens/:id` | Editar item | Dono |
| DELETE | `/api/itens/:id` | Excluir item | Dono |
| GET | `/api/itens/:id/disponibilidades` | Ver agenda | Público |
| POST | `/api/itens/:id/disponibilidades` | Adicionar data/horário | Dono |
| PUT | `/api/disponibilidades/:id` | Mudar status livre/reservado | Dono |
| DELETE | `/api/disponibilidades/:id` | Remover data/horário | Dono |

## Regras de negócio

- O e-mail do proprietário é único.
- Só o dono de um item pode editá-lo, excluí-lo ou alterar sua agenda.
- Horários do mesmo item na mesma data não podem se sobrepor. Registro sem hora vale para o dia inteiro.
- A hora final deve ser depois da inicial.
- Fotos: apenas JPG ou PNG, até 2 MB.
- A reserva é marcada manualmente pelo proprietário.

## Equipe

- MARCOS DE OLIVEIRA DA SILVA
- NÁDIA MARIA LEÃO XAVIER
- SILVIA LETICIA MICHILES AGUIAR
