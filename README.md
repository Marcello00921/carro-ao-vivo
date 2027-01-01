# Carro ao vivo

Página que lê o carro por Bluetooth (leitor OBD2 ELM327) direto no navegador e diz o que está certo, o que não está e o que fazer. No iPhone, abra no Bluefy.

Só leitura: não apaga códigos, não grava e não aciona nada no carro. Os números só saem do celular se você abrir um link pessoal de envio.

## Arquivos

- `carrega.js`: chama os outros sempre na versão nova.
- `dados.js`: tabelas de códigos e decodificação. A lista `PODE` barra tudo o que não é leitura.
- `analise.js`: o parecer. Roda também no Node.
- `cofre.js`: memória do aparelho.
- `carro.js`: Bluetooth, laço de leitura, puxadas, viagens e envio.
- `tela.js`: moldura, telas Agora e Módulos. `puxadas.js`, `viagens.js` e `codigos.js`: as outras três.
- `MAPA.md`: os códigos que o módulo do motor respondeu, com nome, fórmula e confiança.
- `banco/`: mudança proposta no servidor e a volta. Não aplicada.
- `obd.js`: versão 14 inteira, guardada como volta. Para voltar, basta o `carrega.js` antigo.

## Regras do parecer

- Todo aviso tem prova em número, certeza, próxima ação e, se houver, o dado que falta.
- Sem leitura é cinza. Nunca vira verde.
- Código que nunca muda de valor não prova nada.
- Alarme pede duas leituras seguidas.
- Os limites (`LIM`) são nossos e conservadores, não da fábrica.
- Varredura larga de códigos só com o carro parado e o motor desligado.

## Testes

- `node teste/analise.test.js`: o parecer, com dado sintético e, se existir, `privado/amostras.json`.
- `node teste/roda.js [cena]`: a página inteira num navegador, com um carro de mentira. Precisa do Playwright e de gravações próprias em `privado/`, que fica fora do git.
