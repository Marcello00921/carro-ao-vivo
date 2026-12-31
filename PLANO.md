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
| Pressão real da bomba de baixa | Sem ela não dá para dizer qual bomba limita | Mapear com o motor desligado; manômetro na oficina resolve de vez |
| Código `1219` | Candidato a pressão da baixa: três leituras acompanharam o pedido | A versão 15 já grava junto com o pedido |
| Detonação por cilindro | O único código que respondeu nunca mudou de valor | Mapear e procurar um código que se mexa com a carga |
| Motivo do EPC | O módulo do motor e a coluna de direção não responderam à leitura completa | Ler os módulos com a ignição ligada e o motor desligado |
| Etanol abaixo de 92% | Não há medida para comparar | Só em dinamômetro, com o preparador, e com a detonação visível |
| Temperatura do câmbio | Sem código conhecido para o Aisin deste carro | Pesquisar e testar parado |
