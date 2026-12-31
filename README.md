# Whitecastle AI · 0.2.0
Destino proposto no GitHub — WhitecastlePT/whitecastle-ai

CLI local para alternar entre projetos e recuperar decisões em Markdown. O perfil pertence ao utilizador do sistema operativo. O registo de pastas não requer alterações ao código nem um repositório Git. Obsidian e Claude Code são opcionais.

## Instalar no Windows
Node.js 22 ou posterior. No PowerShell, na pasta do ZIP extraído, sem privilégios de administrador, executa uma linha de cada vez.

~~~powershell
node --test
npm.cmd install -g . --install-links
wcai --version
wcai setup "O meu nome"
~~~

Em alternativa instala o ficheiro tgz diretamente com npm.cmd install -g .\whitecastle-ai-0.2.0.tgz. Não instales pelo nome do pacote no registo npm. Se o comando não aparecer, verifica npm.cmd prefix -g e o PATH e reabre o terminal. Para remover o programa usa npm.cmd uninstall -g whitecastle-ai. Os dados pessoais são preservados.

## Experimentar
Abre uma pasta de código no PowerShell. O nome curto aceita letras minúsculas ASCII, algarismos e hífen, começa com uma letra e tem até 40 caracteres.

~~~powershell
wcai init demo
wcai
wcai stack
wcai session "CSV em UTF-8. Próxima tarefa: validar acentos."
wcai memory add "A exportação CSV exclui dados pessoais."
wcai memory global "Preferência geral por documentação em Markdown."
wcai memory search "CSV"
wcai resume
wcai vault
wcai agents
wcai skills
~~~

De outra pasta podes executar whitecastle-ai, wcai projects, wcai resume demo, wcai doctor e wcai memory search "CSV" --all. Sem --all, a pesquisa inclui memória pessoal e o cofre reconhecido. Em pastas de projetos aninhados vence a raiz mais específica. init recusa nomes e caminhos duplicados. Se mudares uma raiz, com a CLI fechada faz cópia de projects.json e corrige o caminho absoluto no registo. Não existe migração automática.

## Obsidian, Claude Code e Codex
Abre o caminho indicado por wcai vault demo como cofre no Obsidian. Para trabalhar sobre as notas no Claude Code, a partir de qualquer pasta executa:

~~~powershell
Set-Location -LiteralPath (wcai vault demo)
claude
~~~

Experimenta /retomar, /triagem, /decisao, /literatura e /passagem. No Codex pede a leitura de AGENTS.md e Manual.md. Os subagentes e comandos são específicos de Claude. A CLI guarda apenas notas explícitas. Revê a passagem e executa wcai session "texto aprovado" no terminal. Não há captura automática de conversas, injeção do perfil em fornecedores, partilha de equipa, edição externa de código nem serviços permanentes.

## Armazenamento e limites
- ~/.whitecastle-ai/profile.json e projects.json guardam o nome, idioma e pastas registadas. Knowledge contém notas globais. O nome indicado serve para apresentação, sem autenticação.
- ~/WhitecastleWorkspaces/<nome> contém cada cofre. O leitor pesquisa Markdown na raiz, Notas e Sessoes, sem indexar outros diretórios. Limites de 1 MiB por ficheiro e 25 linhas de resposta. A pesquisa é textual e ignora maiúsculas.
- stack identifica nomes e extensões até três níveis e 2500 entradas, com exclusões para diretórios de dependências. São indícios. Para personalizar, cria ~/.whitecastle-ai/stack.json com {".ex":"Elixir"}.
- Os ficheiros são locais em texto simples. A pesquisa por projeto é um filtro, sem isolamento entre utilizadores da mesma conta. Evita segredos nas notas e comandos, que podem ficar no histórico da shell. Clientes e extensões podem transmitir dados aos fornecedores. Mantém dados de trabalho separados.
- wcai legacy preserva os comandos do antigo gerador, por exemplo wcai legacy plan teste. O registo novo não importa automaticamente cofres antigos. Usa um nome novo. O modo legacy não deve ser usado para alterar cofres existentes.
- O catálogo é local. Revê alterações antes de instalar. Usa dados fictícios nos testes. Ver docs/Analise-Ecossistemas.md para o estudo histórico v0.1 e docs/piloto.csv para ensaios. A numeração do roteiro original foi revista.
- Antes de publicar escolhe licença, autoria e visibilidade. O pacote tem private=true para evitar publicação acidental no npm. A CI do GitHub valida o código em Windows e Linux quando o repositório for criado.
