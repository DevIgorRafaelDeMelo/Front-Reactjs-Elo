# Front ELO – Gestão de Honorários (homologação)

O site institucional anterior permanece no histórico Git e na branch de backup. Este repositório contém
a interface React compilada da prévia de teste fornecida, sem o simulador
de autenticação ou banco de dados no navegador. Esta entrega não substitui
o código-fonte React original, que não foi fornecido.

Servidor/API de homologação: https://elo-sistema-homologacao.up.railway.app

O servidor Node deste diretório entrega somente os arquivos do front e
encaminha chamadas /api ao endereço HTTPS fixo, preservando a mesma origem
para o navegador. O banco de dados, usuários, sessões, anexos e regras
continuam no serviço Railway. Nenhuma senha ou banco é incluído aqui.
Não é necessário abrir CORS para outros domínios.

## Testar
Requer Node.js 24.
```sh
npm test
npm start
```
Abra http://localhost:4173. Em uma hospedagem separada, use HTTPS e configure
`HOST=0.0.0.0` e a porta da plataforma. Não hospedar como GitHub Pages
(estático), porque o pequeno proxy Node é necessário. Não habilitar acesso
a dados reais antes da homologação e dos backups.

Configuração inicial e senhas são as mesmas do sistema no Railway (não as
senhas do servidor local no PC). O endereço do backend está em server.mjs.

## Vercel
A configuração vercel.json usa a interface estática em public/ e a função
api/index.mjs para encaminhar requisições ao Railway sem abrir CORS. O
servidor direto do Railway continua indicado para anexos maiores que o
limite de payload da Vercel (4,5 MB). Nenhuma variável de senha deve ser
armazenada no Vercel ou no repositório.
