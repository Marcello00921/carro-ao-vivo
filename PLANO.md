# Plano da versão 15

Uma etapa por vez. Cada uma fecha com teste no simulador e um commit. Nada vai ao ar sem o ok do dono.

1. **Agora**: frase no topo e um cartão por sistema, com prova, certeza e próxima ação.
2. **Puxadas**: cada uma guardada e comparada por giro, com o etanol do dia.
3. **Códigos**: códigos do motor e a tabela do que o carro responde.
4. **Módulos**: leitura que insiste quando falha e mapeamento só com o motor desligado.
5. **Viagens**: resumo guardado de cada saída.
6. **Servidor**: `banco/001_carro.sql`, com a volta em `banco/001_volta.sql`. Só aplicar depois do ok.

## Falta medir no carro

| O que | Por que importa | Como |
|---|---|---|
| Pressão real da bomba de baixa | Sem ela não dá para dizer qual bomba limita | O módulo não oferece (3.219 códigos perguntados). Manômetro na oficina ou sensor à parte |
| Detonação por cilindro | O código com esse nome nunca mudou de valor | A versão 15 grava quatro candidatos (`10E2` a `10E5`) e os quatro sensores crus com o pé embaixo |
| Coluna de direção | Não respondeu em 70C/776 | Achar o endereço certo ou ler com aparelho da marca |
| Etanol abaixo de 92% | Não há medida para comparar | Só em dinamômetro, com o preparador, e com a detonação visível |
| Temperatura do câmbio | Sem código conhecido para o Aisin deste carro | Pesquisar e testar parado |
