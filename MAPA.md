# Mapa do módulo do motor

Códigos do serviço 22 (só leitura) que o módulo respondeu em 31/12/2026: 334. Com nome: 149. Sem nome: 185. Perguntados: 3.219. Mapeamento completo.

Não apareceram: pressão real da bomba de baixa e atraso por detonação com nome provado. Candidatos ao atraso: `10E2` a `10E5`.

- **Confirmado**: o valor se comportou como o nome diz, neste carro.
- **Suposição**: o nome vem da base aberta [OBDb](https://github.com/OBDb/Volkswagen-Jetta), em inglês, e ainda falta prova. Ela mistura motores diferentes: quando o tamanho da resposta não bate com o da base, o nome foi descartado. Ainda pode haver nome de diesel ou de 2.0 que não vale aqui.
- N é o número cru. A faixa normal dos que a página usa está em `codigos.js`.

| Código | Nome | Fórmula | Unidade | Bytes | Confiança |
|---|---|---|---|---|---|
| 1002 | A/C compressor torque, requested | N ÷ 10, com sinal | Nm | 2 | suposição |
| 1004 | sem nome | – | – | 2 | – |
| 1010 | Engine torque | N ÷ 10, com sinal | Nm | 2 | suposição |
| 1017 | A/C refrigerant pressure | N × 2, com sinal | ? | 2 | suposição |
| 101A | A/C compressor torque | N ÷ 10, com sinal | Nm | 2 | suposição |
| 101C | Generator load signal | N ÷ 100, com sinal | % | 2 | suposição |
| 101E | sem nome | – | – | 1 | – |
| 1026 | Mass airflow sensor 1 bank 1 raw value | N × 1000 ÷ 10000, com sinal | ? | 2 | suposição |
| 1028 | Downshift point adaptation voltage | N ÷ 5 | mV | 2 | suposição |
| 102A | Accelerator pedal, sensor 1 voltage | N ÷ 5 | mV | 2 | suposição |
| 102B | Accelerator pedal, sensor 2 voltage | N ÷ 5 | mV | 2 | suposição |
| 103E | sem nome | – | – | 1 | – |
| 103F | sem nome | – | – | 1 | – |
| 1059 | Accelerator pedal torque limit | N ÷ 10, com sinal | Nm | 2 | suposição |
| 105C | sem nome | – | – | 2 | – |
| 105F | sem nome | – | – | 1 | – |
| 107A | sem nome | – | – | 1 | – |
| 107D | Torque limitation | N ÷ 10 | Nm | 2 | suposição |
| 10BE | Requested torque, amount for auxiliary units | N ÷ 10, com sinal | Nm | 2 | suposição |
| 10D3 | sem nome | – | – | 2 | – |
| 10D4 | sem nome | – | – | 2 | – |
| 10D6 | sem nome | – | – | 2 | – |
| 10DB | sem nome | – | – | 2 | – |
| 10DE | sem nome | – | – | 2 | – |
| 10E0 | Odometer | N | km | 4 | suposição |
| 10E2 | Candidato 1 a atraso do ponto por detonação | ver `dados.js` | ° | 1 | suposição |
| 10E3 | Candidato 2 a atraso do ponto por detonação | ver `dados.js` | ° | 1 | suposição |
| 10E4 | Candidato 3 a atraso do ponto por detonação | ver `dados.js` | ° | 1 | suposição |
| 10E5 | Candidato 4 a atraso do ponto por detonação | ver `dados.js` | ° | 1 | suposição |
| 10EA | Bomba de alta: ângulo de abertura da válvula | ver `dados.js` | ° | 2 | suposição |
| 10EB | Bomba de alta: ângulo de fechamento da válvula | ver `dados.js` | ° | 2 | suposição |
| 10EC | Valve timing, the difference between the, actual and the set angle | N ÷ 64, com sinal | ° | 2 | suposição |
| 10ED | sem nome | – | – | 2 | – |
| 1124 | Camshaft speed | N × 2500 ÷ 10000 | rpm | 2 | suposição |
| 1125 | Camshaft adaptation, intake bank 1, phase position | N ÷ 50, com sinal | ° | 2 | suposição |
| 1128 | Camshaft adaptation, exhaust bank 1, phase position | N ÷ 50, com sinal | ° | 2 | suposição |
| 112A | sem nome | – | – | 1 | – |
| 1130 | Coolant fan 1, activation | N × 100 ÷ 10000, com sinal | % | 2 | suposição |
| 1135 | Coolant temperature at radiator outlet, raw value | N | número | 2 | suposição |
| 1136 | Height correction | N × 0,0000610348 | número | 2 | suposição |
| 1139 | Mean injection quantity | N ÷ 100, com sinal | ? | 2 | suposição |
| 113A | SEG_AD_MMV_ER_H, 2 | N × 78123 ÷ 327670000, com sinal | % | 2 | suposição |
| 113F | sem nome | – | – | 2 | – |
| 1145 | sem nome | – | – | 2 | – |
| 1146 | Misfires total | N | número | 2 | suposição |
| 1147 | Misfires / 1000 revolutions, cylinder 1 | N | número | 2 | suposição |
| 1148 | Misfires / 1000 revolutions, cylinder 3 | N | número | 2 | suposição |
| 1149 | Misfires / 1000 revolutions, cylinder 4 | N | número | 2 | suposição |
| 114A | Misfires / 1000 revolutions, cylinder 2 | N | número | 2 | suposição |
| 114F | Misfires, cylinder 1 | N | número | 2 | suposição |
| 1150 | Misfires, cylinder 3 | N | número | 2 | suposição |
| 1151 | Misfires, cylinder 4 | N | número | 2 | suposição |
| 1152 | Misfires, cylinder 2 | N | número | 2 | suposição |
| 115C | sem nome | – | – | 2 | – |
| 1160 | Odometer, high resolution | N ÷ 1000 | km | 4 | suposição |
| 1161 | Engine RPM at idle required | N ÷ 2, com sinal | rpm | 2 | suposição |
| 1199 | sem nome | – | – | 2 | – |
| 11A3 | Ea888b boost pressure regulator, commanded | N × 20 ÷ 51 | % | 1 | suposição |
| 11A4 | Bomba de baixa: comando | ver `dados.js` | % | 2 | suposição |
| 11AC | Mass air flow through throttle | N ÷ 10 | ? | 2 | suposição |
| 11AD | Mass air flow, commanded | N ÷ 10 | ? | 2 | suposição |
| 11B7 | sem nome | – | – | 1 | – |
| 11B8 | Air leakage | N ÷ 10 | ? | 2 | suposição |
| 11B9 | Oil pressure valve switch, control | N | número | 1 | suposição |
| 11BA | Oil level | N ÷ 2500 | centimeters | 2 | suposição |
| 11BB | Oil level, critical | N ÷ 2500 | centimeters | 2 | suposição |
| 11BC | sem nome | – | – | 1 | – |
| 11BD | Óleo do motor | ver `dados.js` | °C | 2 | suposição |
| 11BE | sem nome | – | – | 2 | – |
| 11C0 | sem nome | – | – | 2 | – |
| 11C2 | sem nome | – | – | 2 | – |
| 11CA | sem nome | – | – | 2 | – |
| 11CE | Bomba de baixa: pressão pedida | ver `dados.js` | bar | 2 | suposição |
| 11CF | Brake booster pressure | N × 19531 ÷ 500000 | ? | 2 | suposição |
| 11D1 | Brake booster raw pressure | N | ? | 2 | suposição |
| 11D2 | High pressure control, adaptation | N ÷ 2000, com sinal | ? | 2 | suposição |
| 11D5 | Bomba de alta: erro de pressão | ver `dados.js` | bar | 2 | suposição |
| 11D7 | Bomba de alta: pressão pedida | ver `dados.js` | bar | 2 | confirmado |
| 11DC | Manifold absolute pressure, raw value | N × 5 ÷ 64 | ? | 2 | suposição |
| 11DD | Turbo: pressão pedida | ver `dados.js` | kPa | 2 | confirmado |
| 11E0 | Commanded crankshaft torque | N ÷ 10, com sinal | Nm | 2 | suposição |
| 11E6 | Diesel particulate filter exhaust gas flow volume | N × 1000 ÷ 10000, com sinal | número | 2 | suposição |
| 11F0 | Boost pressure, actual | N ÷ 128 | kPa | 2 | suposição |
| 11F1 | sem nome | – | – | 2 | – |
| 11FF | Ea888b boost pressure control, adaptation value 0 | N × 281 ÷ 100, com sinal | ? | 1 | suposição |
| 1200 | Ea888b boost pressure control, adaptation value 1 | N × 281 ÷ 100, com sinal | ? | 1 | suposição |
| 1201 | Ea888b boost pressure control, adaptation value 2 | N × 281 ÷ 100, com sinal | ? | 1 | suposição |
| 1202 | Ea888b boost pressure control, adaptation value 3 | N × 281 ÷ 100, com sinal | ? | 1 | suposição |
| 120B | sem nome | – | – | 2 | – |
| 120D | sem nome | – | – | 2 | – |
| 120E | Sensor de detonação, cil. 1 | ver `dados.js` | cru | 2 | suposição |
| 120F | Sensor de detonação, cil. 3 | ver `dados.js` | cru | 2 | suposição |
| 1210 | Sensor de detonação, cil. 4 | ver `dados.js` | cru | 2 | suposição |
| 1211 | Sensor de detonação, cil. 2 | ver `dados.js` | cru | 2 | suposição |
| 1216 | Relative load value | N × 0,0234403081 | número | 2 | suposição |
| 1219 | Sem nome provado | ver `dados.js` | cru | 2 | suposição |
| 121C | Air filling | N × 11719 ÷ 500000 | % | 2 | suposição |
| 1221 | Accelerator pedal sensor 1 | N ÷ 5, com sinal | mV | 2 | suposição |
| 1222 | Torque loss adaptation, A/C compressor + gear engaged | N ÷ 10, com sinal | Nm | 2 | suposição |
| 1223 | Torque loss adaptation, A/C compressor | N ÷ 10, com sinal | Nm | 2 | suposição |
| 1224 | Torque loss adaptation, gear engaged | N ÷ 10, com sinal | Nm | 2 | suposição |
| 1225 | Torque loss adaptation at idle | N ÷ 10, com sinal | Nm | 2 | suposição |
| 122C | sem nome | – | – | 2 | – |
| 122D | sem nome | – | – | 2 | – |
| 122E | sem nome | – | – | 2 | – |
| 122F | sem nome | – | – | 2 | – |
| 1230 | Maximum oil level for the service interval | N ÷ 250 | millimeters | 2 | suposição |
| 1231 | Minimum oil level for the service interval | N ÷ 250 | millimeters | 2 | suposição |
| 123A | sem nome | – | – | 2 | – |
| 123B | sem nome | – | – | 1 | – |
| 1248 | sem nome | – | – | 1 | – |
| 1249 | sem nome | – | – | 4 | – |
| 124A | sem nome | – | – | 4 | – |
| 126B | sem nome | – | – | 1 | – |
| 126C | sem nome | – | – | 1 | – |
| 126F | sem nome | – | – | 2 | – |
| 1270 | sem nome | – | – | 2 | – |
| 127B | Variable valve timing, intake, bank 1, regulation | N × 0,0030517549 | % | 2 | suposição |
| 127D | Variable valve timing, intake, bank 1, switch on | N × 0,0030517549 | % | 2 | suposição |
| 1282 | Escape na saída do motor | ver `dados.js` | °C | 2 | suposição |
| 128A | Combustível | ver `dados.js` | °C | 1 | suposição |
| 128C | Tempo de injeção | ver `dados.js` | ms | 4 | suposição |
| 1290 | Oxygen sensor 1 bank 1 ceramic temperature | N × 234,37 ÷ 10000 + (-273,15) | °C | 2 | suposição |
| 1291 | sem nome | – | – | 1 | – |
| 1295 | sem nome | – | – | 2 | – |
| 12A0 | sem nome | – | – | 2 | – |
| 12A1 | sem nome | – | – | 2 | – |
| 12A2 | sem nome | – | – | 2 | – |
| 12A4 | sem nome | – | – | 2 | – |
| 12AA | sem nome | – | – | 2 | – |
| 12B0 | Acceleration | N × 10 ÷ 10000, com sinal | metersPerSecondSquared | 2 | suposição |
| 12B7 | sem nome | – | – | 2 | – |
| 12B8 | sem nome | – | – | 2 | – |
| 12BD | sem nome | – | – | 3 | – |
| 12C0 | sem nome | – | – | 2 | – |
| 12C2 | sem nome | – | – | 1 | – |
| 12C5 | sem nome | – | – | 1 | – |
| 12C6 | sem nome | – | – | 1 | – |
| 12C8 | sem nome | – | – | 1 | – |
| 12D0 | sem nome | – | – | 2 | – |
| 12D2 | sem nome | – | – | 1 | – |
| 12E2 | sem nome | – | – | 2 | – |
| 12E3 | sem nome | – | – | 1 | – |
| 12EB | sem nome | – | – | 1 | – |
| 12EC | sem nome | – | – | 2 | – |
| 12EE | sem nome | – | – | 1 | – |
| 12F0 | sem nome | – | – | 2 | – |
| 12F8 | sem nome | – | – | 1 | – |
| 1307 | sem nome | – | – | 2 | – |
| 1315 | sem nome | – | – | 1 | – |
| 1316 | sem nome | – | – | 1 | – |
| 1317 | sem nome | – | – | 2 | – |
| 131B | sem nome | – | – | 1 | – |
| 1325 | sem nome | – | – | 1 | – |
| 132E | sem nome | – | – | 1 | – |
| 1330 | sem nome | – | – | 1 | – |
| 1331 | sem nome | – | – | 1 | – |
| 1337 | sem nome | – | – | 2 | – |
| 1338 | sem nome | – | – | 1 | – |
| 133C | sem nome | – | – | 2 | – |
| 133F | Torque reduction request from ESP | N ÷ 10, com sinal | Nm | 4 | suposição |
| 1340 | Torque increase request from ESP | N ÷ 10, com sinal | Nm | 4 | suposição |
| 1341 | Camshaft end position | N ÷ 5, com sinal | ° | 2 | suposição |
| 136C | Camshaft adjustment, exhaust bank 1, actual value | N ÷ 125, com sinal | ° | 2 | suposição |
| 136E | Comando de admissão: real | ver `dados.js` | ° | 2 | confirmado |
| 1371 | Camshaft adjustment, exhaust bank 1, specified value | N ÷ 125, com sinal | ° | 2 | suposição |
| 1373 | Comando de admissão: pedido | ver `dados.js` | ° | 2 | confirmado |
| 137B | sem nome | – | – | 1 | – |
| 137C | sem nome | – | – | 1 | – |
| 1382 | sem nome | – | – | 2 | – |
| 1391 | sem nome | – | – | 1 | – |
| 1394 | sem nome | – | – | 2 | – |
| 139A | sem nome | – | – | 2 | – |
| 13A0 | sem nome | – | – | 1 | – |
| 13F4 | Detonação: ponto tirado, cil. 4 | ver `dados.js` | ° | 2 | suposição, e nunca mudou de valor |
| 1428 | sem nome | – | – | 2 | – |
| 1460 | sem nome | – | – | 4 | – |
| 1464 | sem nome | – | – | 4 | – |
| 146D | sem nome | – | – | 1 | – |
| 1471 | sem nome | – | – | 1 | – |
| 1474 | sem nome | – | – | 1 | – |
| 1475 | sem nome | – | – | 1 | – |
| 1477 | sem nome | – | – | 1 | – |
| 1480 | sem nome | – | – | 3 | – |
| 1481 | sem nome | – | – | 3 | – |
| 1490 | Brake booster low pressure, actual | N × 39063 ÷ 1000000 | ? | 2 | suposição |
| 14AF | sem nome | – | – | 1 | – |
| 14B4 | Fuel level input, v1 | N ÷ 100 | L | 2 | suposição |
| 14CB | Marcha | ver `dados.js` | – | 1 | suposição |
| 14D1 | Pre-injection 2 duration | N × 0,4 ÷ 1000, com sinal | ms | 2 | suposição |
| 14D2 | sem nome | – | – | 1 | – |
| 14D3 | sem nome | – | – | 1 | – |
| 14D4 | sem nome | – | – | 2 | – |
| 14F9 | sem nome | – | – | 1 | – |
| 1507 | Cat. converter oxygen storage capacity measured | N × 1000 ÷ 10000 | ? | 2 | suposição |
| 150C | sem nome | – | – | 2 | – |
| 150D | sem nome | – | – | 2 | – |
| 1510 | sem nome | – | – | 1 | – |
| 1511 | Coolant temperature, maximum value | N × 3 ÷ 4 + (-48) | °C | 1 | suposição |
| 1512 | Coolant temperature, minimum value | N × 3 ÷ 4 + (-48) | °C | 1 | suposição |
| 1513 | Coolant temperature linear | N × 29297 ÷ 10000000 + (-48) | °C | 2 | suposição |
| 1514 | sem nome | – | – | 1 | – |
| 1518 | sem nome | – | – | 1 | – |
| 1558 | sem nome | – | – | 1 | – |
| 1578 | sem nome | – | – | 2 | – |
| 1588 | sem nome | – | – | 1 | – |
| 1595 | sem nome | – | – | 1 | – |
| 159F | High fuel pressure, actual | N ÷ 2000 | ? | 2 | suposição |
| 15A4 | Oil level, static measured | N ÷ 250 | millimeters | 2 | suposição |
| 15A6 | sem nome | – | – | 1 | – |
| 15A7 | sem nome | – | – | 2 | – |
| 15A8 | sem nome | – | – | 1 | – |
| 15AC | sem nome | – | – | 1 | – |
| 15AE | sem nome | – | – | 1 | – |
| 15AF | sem nome | – | – | 1 | – |
| 15B2 | sem nome | – | – | 1 | – |
| 15B4 | sem nome | – | – | 1 | – |
| 15B5 | sem nome | – | – | 1 | – |
| 15B7 | Engine oil sump temperature | N × 9 ÷ 50 + (-460) | fahrenheit | 2 | suposição |
| 15B8 | sem nome | – | – | 2 | – |
| 15B9 | Oil level, average dynamic value | N ÷ 250 | millimeters | 2 | suposição |
| 15BA | sem nome | – | – | 1 | – |
| 15C0 | sem nome | – | – | 1 | – |
| 15C1 | Intake air temperature before throttle valve, raw value | N × 3 ÷ 4 + (-48) | °C | 1 | suposição |
| 15CD | Coolant temperature at radiator outlet v.1 | N ÷ 10 + (-273,1), com sinal | °C | 2 | suposição |
| 15CF | Longitudinal acceleration, raw | N × 10 ÷ 10000, com sinal | metersPerSecondSquared | 2 | suposição |
| 15D1 | Vehicle lateral acceleration, raw value | N × 100 ÷ 10000, com sinal | gravity | 2 | suposição |
| 15D4 | Lambda output value | N × 199997 ÷ 6553500000 | número | 2 | suposição |
| 15D5 | sem nome | – | – | 1 | – |
| 15D6 | sem nome | – | – | 1 | – |
| 15E5 | sem nome | – | – | 1 | – |
| 1602 | sem nome | – | – | 1 | – |
| 1603 | sem nome | – | – | 2 | – |
| 1605 | sem nome | – | – | 1 | – |
| 161E | sem nome | – | – | 2 | – |
| 1620 | sem nome | – | – | 1 | – |
| 1622 | sem nome | – | – | 1 | – |
| 1625 | sem nome | – | – | 1 | – |
| 1627 | sem nome | – | – | 1 | – |
| 1628 | sem nome | – | – | 1 | – |
| 1629 | sem nome | – | – | 1 | – |
| 162A | sem nome | – | – | 2 | – |
| 162B | sem nome | – | – | 2 | – |
| 162C | sem nome | – | – | 2 | – |
| 162D | sem nome | – | – | 4 | – |
| 1633 | Longitudinal acceleration | N ÷ 1000, com sinal | metersPerSecondSquared | 2 | suposição |
| 163A | sem nome | – | – | 1 | – |
| 1641 | sem nome | – | – | 1 | – |
| 1644 | Lateral acceleration | N ÷ 100, com sinal | metersPerSecondSquared | 2 | suposição |
| 1688 | sem nome | – | – | 1 | – |
| 16A2 | sem nome | – | – | 2 | – |
| 16AB | sem nome | – | – | 1 | – |
| 16AC | sem nome | – | – | 2 | – |
| 16AD | sem nome | – | – | 2 | – |
| 16AE | sem nome | – | – | 2 | – |
| 16AF | sem nome | – | – | 2 | – |
| 16B0 | sem nome | – | – | 2 | – |
| 16B1 | sem nome | – | – | 2 | – |
| 16B2 | sem nome | – | – | 4 | – |
| 16B3 | sem nome | – | – | 2 | – |
| 16C4 | sem nome | – | – | 2 | – |
| 16C5 | Throttle regulator nominal value | N ÷ 128 | % | 2 | suposição |
| 16D3 | sem nome | – | – | 1 | – |
| 16D4 | sem nome | – | – | 1 | – |
| 16D5 | sem nome | – | – | 1 | – |
| 16D8 | sem nome | – | – | 2 | – |
| 16E0 | sem nome | – | – | 2 | – |
| 16E1 | sem nome | – | – | 4 | – |
| 16E2 | sem nome | – | – | 2 | – |
| 16E3 | sem nome | – | – | 2 | – |
| 16E4 | sem nome | – | – | 2 | – |
| 16E5 | sem nome | – | – | 4 | – |
| 16EC | Charge pressure regulator, lower threshold adaptation | N ÷ 5, com sinal | mV | 2 | suposição |
| 16ED | Charge pressure regulator, upper threshold adaptation | N ÷ 5, com sinal | mV | 2 | suposição |
| 16EE | Boost pressure actuator, commanded duty | N × 0,0122068184, com sinal | % | 2 | suposição |
| 1704 | sem nome | – | – | 4 | – |
| 1708 | sem nome | – | – | 2 | – |
| 1709 | sem nome | – | – | 2 | – |
| 1710 | Fuel mix correction coefficient | N × 0,0030518 + (-273,1) | número | 2 | suposição |
| 1715 | Pré-ignição, total guardado, cil. 1 | ver `dados.js` | x | 2 | suposição |
| 1716 | Pré-ignição, total guardado, cil. 3 | ver `dados.js` | x | 2 | suposição |
| 1717 | Pré-ignição, total guardado, cil. 4 | ver `dados.js` | x | 2 | suposição |
| 1718 | Pré-ignição, total guardado, cil. 2 | ver `dados.js` | x | 2 | suposição |
| 171A | Mistura, cil. 1 | ver `dados.js` | × | 2 | suposição |
| 171B | Mistura, cil. 3 | ver `dados.js` | × | 2 | suposição |
| 171C | Mistura, cil. 4 | ver `dados.js` | × | 2 | suposição |
| 171D | Mistura, cil. 2 | ver `dados.js` | × | 2 | suposição |
| 1722 | Pré-ignição, cil. 1 | ver `dados.js` | x | 2 | suposição |
| 1723 | Pré-ignição, cil. 3 | ver `dados.js` | x | 2 | suposição |
| 1724 | Pré-ignição, cil. 4 | ver `dados.js` | x | 2 | suposição |
| 1725 | Pré-ignição, cil. 2 | ver `dados.js` | x | 2 | suposição |
| 1728 | sem nome | – | – | 1 | – |
| 1729 | sem nome | – | – | 1 | – |
| 173C | sem nome | – | – | 1 | – |
| 173D | sem nome | – | – | 1 | – |
| 1740 | Intake camshaft, adaptation sensor tolerance | N × 0,021973, com sinal | ° | 2 | suposição |
| 1741 | sem nome | – | – | 1 | – |
| 1742 | sem nome | – | – | 1 | – |
| 1745 | sem nome | – | – | 2 | – |
| 1746 | sem nome | – | – | 2 | – |
| 174A | Exhaust camshaft, adaptation bias | N × 0,021973, com sinal | ° | 2 | suposição |
| 174B | Intake camshaft, adaptation bias | N × 0,021973, com sinal | ° | 2 | suposição |
| 1755 | Exhaust camshaft, adaptation sensor tolerance | N × 0,021973, com sinal | ° | 2 | suposição |
| 1756 | sem nome | – | – | 1 | – |
| 1757 | sem nome | – | – | 1 | – |
| 1761 | sem nome | – | – | 1 | – |
| 1762 | sem nome | – | – | 1 | – |
| 1763 | sem nome | – | – | 2 | – |
| 1777 | sem nome | – | – | 4 | – |
| 1778 | sem nome | – | – | 4 | – |
| 2001 | sem nome | – | – | 1 | – |
| 2096 | sem nome | – | – | 1 | – |
| 24FC | Fuel tank fill level | N × 1000 ÷ 10000 | L | 2 | suposição |
| 392D | sem nome | – | – | 1 | – |
| 392F | sem nome | – | – | 1 | – |
| 3931 | sem nome | – | – | 2 | – |
| 3932 | sem nome | – | – | 2 | – |
| 3933 | sem nome | – | – | 1 | – |
| 430E | Number of injections | N | número | 2 | suposição |
| F406 | Espelho do código comum 01 06 | igual ao comum | – | 1 | suposição |
| F407 | Espelho do código comum 01 07 | igual ao comum | – | 1 | suposição |
| F40C | Espelho do código comum 01 0C | igual ao comum | – | 2 | suposição |
| F40D | Espelho do código comum 01 0D | igual ao comum | – | 1 | suposição |
| F41F | Espelho do código comum 01 1F | igual ao comum | – | 2 | suposição |
| F421 | Espelho do código comum 01 21 | igual ao comum | – | 2 | suposição |
| F42F | Espelho do código comum 01 2F | igual ao comum | – | 1 | suposição |
| F430 | Espelho do código comum 01 30 | igual ao comum | – | 1 | suposição |
| F431 | Espelho do código comum 01 31 | igual ao comum | – | 2 | suposição |
| F433 | Espelho do código comum 01 33 | igual ao comum | – | 1 | suposição |
| F43C | Espelho do código comum 01 3C | igual ao comum | – | 2 | suposição |
| F442 | Espelho do código comum 01 42 | igual ao comum | – | 2 | suposição |
| F446 | Espelho do código comum 01 46 | igual ao comum | – | 1 | suposição |
| F449 | Espelho do código comum 01 49 | igual ao comum | – | 1 | suposição |
| F44A | Espelho do código comum 01 4A | igual ao comum | – | 1 | suposição |
