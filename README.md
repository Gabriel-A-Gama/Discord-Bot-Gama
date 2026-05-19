# 🐺 Wolf Loaders Bot

Bot de moderação e utilidades para o servidor Discord **Wolf Loaders**.

## ✨ Funcionalidades

- Moderação: ban, kick, warn automático (kick após 5 warns)
- Limpar mensagens em massa
- Sistema de tickets com botões interativos
- Anúncios com embed e @everyone
- Boas-vindas e despedidas automáticas
- Atribuição automática de cargo ao entrar
- Banimento automático de usuários em lista negra
- Anti-flood e filtro de palavras proibidas
- Registro de auditoria (ban, kick, mensagens deletadas)
- Sorteio com reação
- Servidor HTTP para envio de DMs via API externa

---

## 🚀 Como usar

### 1. Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- Uma conta no [Discord Developer Portal](https://discord.com/developers/applications)

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar o bot

Crie um arquivo `config.json` na raiz do projeto com o seu token:

```json
{
  "token": "SEU_TOKEN_AQUI",
  "prefix": "!"
}
```

> ⚠️ **Nunca suba o `config.json` para o GitHub.** Ele já está no `.gitignore`.

Crie também o arquivo `bannedIds.json`:

```json
{
  "bannedUsers": []
}
```

E o arquivo `warn.json`:

```json
{}
```

### 4. Iniciar o bot

```bash
node index.js
```

---

## 📋 Comandos

Todos os comandos usam o prefixo `wolf `.

### 👮 Admin

| Comando | Descrição |
|---|---|
| `wolf help` | Lista os comandos de admin |
| `wolf comandos` | Lista todos os comandos detalhados |
| `wolf warn <@usuário>` | Adiciona um warn. Ao 5º, o usuário é kickado |
| `wolf kick <@usuário> [motivo]` | Expulsa um usuário |
| `wolf ban <@usuário> [motivo]` | Bane um usuário |
| `wolf clear <1-100>` | Apaga mensagens no canal |
| `wolf anuncio <#canal> <mensagem>` | Envia anúncio com embed + @everyone |
| `wolf anuncio2 <#canal> <mensagem>` | Envia anúncio em texto + @everyone |
| `wolf setcargotodos` | Atribui o cargo "Membro" a todos os membros |
| `wolf sorteio <segundos> <prêmio>` | Cria um sorteio com reação 🎉 |

### 🌐 Público

| Comando | Descrição |
|---|---|
| `wolf check` | Verifica se o bot está online |
| `wolf list` | Lista os jogos suportados |
| `wolf ticket` | Abre um ticket de suporte |

---

## 🔧 Configurações no servidor Discord

Para o bot funcionar corretamente, crie os seguintes canais no servidor:

- `🎊boas-vindas-e-saidas` — mensagens de entrada e saída de membros
- `registro-auditoria` — log de bans, kicks e mensagens deletadas

E os seguintes cargos:

- `Admin` — staff que pode ver e encerrar tickets
- `Membro` — cargo atribuído automaticamente ao entrar

---

## 🌐 API HTTP

O bot expõe uma rota HTTP para envio de DMs via serviço externo.

**POST** `/sendMessage`

```json
{
  "userId": "ID_DO_USUARIO_DISCORD",
  "message": "Mensagem a enviar"
}
```

Por padrão roda na porta `3000` (configurável via variável de ambiente `PORT`).

---

## 🔒 Segurança

- Nunca exponha seu token do Discord publicamente
- Proteja a rota `/sendMessage` com autenticação se for exposta à internet
- Mantenha `bannedIds.json` fora do repositório

---

## 📄 Licença

Uso privado — Wolf Loaders.
