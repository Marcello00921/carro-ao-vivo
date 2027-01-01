'use strict';
// Tabelas e decodificação. Sem tela e sem Bluetooth, para poder testar no Node.
const A = (d, i = 0) => d[i], W = (d, i = 0) => d[i] * 256 + d[i + 1], S = d => W(d) > 32767 ? W(d) - 65536 : W(d);
const hx = n => n.toString(16).toUpperCase().padStart(2, '0');
// código: [chave, nome, unidade, conta, casas, bytes, mínimo, máximo]. Fora da faixa é resposta estragada e se joga fora.
const PID = {
  '0C': ['rpm', 'Giro', 'rpm', d => W(d) / 4, 0, 2, 0, 9000],
  '0B': ['map', 'Pressão no coletor', 'kPa', d => A(d), 0, 1, 10, 255],
  '0D': ['kmh', 'Velocidade', 'km/h', d => A(d), 0, 1, 0, 254],
  '0E': ['ponto', 'Ponto de ignição', '°', d => A(d) / 2 - 64, 1, 1, -64, 63],
  '11': ['borb', 'Borboleta', '%', d => A(d) / 2.55, 0, 1, 0, 100],
  '04': ['carga', 'Carga do motor', '%', d => A(d) / 2.55, 0, 1, 0, 100],
  '34': ['lamr', 'Mistura real (lambda)', 'λ', d => W(d) / 32768, 2, 4, .4, 2],
  '24': ['lamr', 'Mistura real (lambda)', 'λ', d => W(d) / 32768, 2, 4, .4, 2],
  '44': ['lamb', 'Mistura pedida (lambda)', 'λ', d => W(d) / 32768, 2, 2, .4, 2],
  '23': ['trilho', 'Bomba de alta: pressão real', 'bar', d => W(d) / 10, 0, 2, 0, 400],
  '59': ['trilho', 'Bomba de alta: pressão real', 'bar', d => W(d) / 10, 0, 2, 0, 400],
  '0A': ['baixa', 'Bomba de baixa (código comum)', 'bar', d => A(d) * 3 / 100, 1, 1, 0, 8],
  '42': ['ecu', 'Tensão no módulo', 'V', d => W(d) / 1000, 1, 2, 5, 18],
  '06': ['stft', 'Correção curta', '%', d => A(d) / 1.28 - 100, 1, 1, -100, 100],
  '07': ['ltft', 'Correção longa', '%', d => A(d) / 1.28 - 100, 1, 1, -100, 100],
  '05': ['agua', 'Água do motor', '°C', d => A(d) - 40, 0, 1, -40, 160],
  '0F': ['ar', 'Ar na admissão', '°C', d => A(d) - 40, 0, 1, -40, 160],
  '01': ['nf', 'Códigos no motor', '', d => A(d) & 127, 0, 4, 0, 127],
  '46': ['fora', 'Ar de fora', '°C', d => A(d) - 40, 0, 1, -40, 70],
  '3C': ['cat', 'Escape (conta do módulo)', '°C', d => W(d) / 10 - 40, 0, 2, -40, 1200],
  '49': ['pedal', 'Acelerador', '%', d => A(d) / 2.55, 0, 1, 0, 100],
  '43': ['cabs', 'Carga absoluta', '%', d => W(d) / 2.55, 0, 2, 0, 400],
  '5C': ['oleo', 'Óleo do motor', '°C', d => A(d) - 40, 0, 1, -40, 170],
  '52': ['eta', 'Etanol no tanque', '%', d => A(d) / 2.55, 0, 1, 0, 100],
  '33': ['baro', 'Pressão do ar', 'kPa', d => A(d), 0, 1, 60, 110],
};
// Leitura própria da VW (serviço 22, só leitura). Fonte dos nomes: base aberta OBDb (Volkswagen-Jetta).
// Último campo: confiança medida NESTE carro. 'suposição' = nome da base ainda não provado pelo comportamento.
const DID = {
  '11D7': ['altap', 'Bomba de alta: pressão pedida', 'bar', d => W(d) / 200, 0, 2, 20, 400, 'confirmado'],
  '11CE': ['baixap', 'Bomba de baixa: pressão pedida', 'bar', d => W(d) / 1000, 1, 2, 1, 15, 'suposição'],
  '11A4': ['bduty', 'Bomba de baixa: comando', '%', d => W(d) / 655.35, 0, 2, 0, 100, 'suposição'],
  '11C8': ['baixad', 'Bomba de baixa: pressão real', 'bar', d => W(d) / 1000, 1, 2, .3, 15, 'suposição'],
  '2025': ['baixad', 'Bomba de baixa: pressão real', 'bar', d => W(d) / 1000, 1, 2, .3, 15, 'suposição'],
  '1AB8': ['baixad', 'Bomba de baixa: pressão real', 'bar', d => S(d) / 1000, 1, 2, .3, 15, 'suposição'],
  // A base chama de «comando do turbo», mas aqui isso daria mais de 100%. Também não é a pressão da baixa: em 31/12 não acompanhou o pedido.
  '1219': ['c1219', 'Sem nome provado', 'cru', d => W(d), 0, 2, 0, 65535, 'suposição'],
  '13F2': ['kn1', 'Detonação: ponto tirado, cil. 1', '°', d => A(d) * .375 - 48, 1, 1, -20, 5, 'suposição'],
  '13F5': ['kn2', 'Detonação: ponto tirado, cil. 2', '°', d => A(d) * .375 - 48, 1, 1, -20, 5, 'suposição'],
  '13F3': ['kn3', 'Detonação: ponto tirado, cil. 3', '°', d => A(d) * .375 - 48, 1, 1, -20, 5, 'suposição'],
  '13F4': ['kn4', 'Detonação: ponto tirado, cil. 4', '°', d => A(d) * .375 - 48, 1, 2, -20, 5, 'suposição'],
  '11DD': ['mapp', 'Turbo: pressão pedida', 'kPa', d => W(d) / 128, 0, 2, 10, 400, 'confirmado'],
  // Quatro códigos vizinhos de 1 byte, em zero com o pé leve. A base dá nome de atraso do ponto só ao 10E5; a ordem dos cilindros não está provada.
  '10E2': ['kr1', 'Candidato 1 a atraso do ponto por detonação', '°', d => (A(d) > 127 ? A(d) - 256 : A(d)) * .75, 1, 1, -40, 10, 'suposição'],
  '10E3': ['kr2', 'Candidato 2 a atraso do ponto por detonação', '°', d => (A(d) > 127 ? A(d) - 256 : A(d)) * .75, 1, 1, -40, 10, 'suposição'],
  '10E4': ['kr3', 'Candidato 3 a atraso do ponto por detonação', '°', d => (A(d) > 127 ? A(d) - 256 : A(d)) * .75, 1, 1, -40, 10, 'suposição'],
  '10E5': ['kr4', 'Candidato 4 a atraso do ponto por detonação', '°', d => (A(d) > 127 ? A(d) - 256 : A(d)) * .75, 1, 1, -40, 10, 'suposição'],
  // Achados no mapeamento de 31/12. Nomes da base aberta; ainda sem prova pelo comportamento.
  '11D5': ['altae', 'Bomba de alta: erro de pressão', 'bar', d => S(d) / 200, 1, 2, -400, 400, 'suposição'],
  '10EB': ['altaf', 'Bomba de alta: ângulo de fechamento da válvula', '°', d => S(d) / 10, 1, 2, -400, 400, 'suposição'],
  '10EA': ['altaa', 'Bomba de alta: ângulo de abertura da válvula', '°', d => S(d) / 10, 1, 2, -400, 400, 'suposição'],
  '128C': ['tinj', 'Tempo de injeção', 'ms', d => (W(d) * 65536 + W(d, 2)) / 2500, 2, 4, 0, 60, 'suposição'],
  '120E': ['kv1', 'Sensor de detonação, cil. 1', 'cru', d => W(d), 0, 2, 0, 65535, 'suposição'],
  '1211': ['kv2', 'Sensor de detonação, cil. 2', 'cru', d => W(d), 0, 2, 0, 65535, 'suposição'],
  '120F': ['kv3', 'Sensor de detonação, cil. 3', 'cru', d => W(d), 0, 2, 0, 65535, 'suposição'],
  '1210': ['kv4', 'Sensor de detonação, cil. 4', 'cru', d => W(d), 0, 2, 0, 65535, 'suposição'],
  '1715': ['pt1', 'Pré-ignição, total guardado, cil. 1', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '1718': ['pt2', 'Pré-ignição, total guardado, cil. 2', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '1716': ['pt3', 'Pré-ignição, total guardado, cil. 3', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '1717': ['pt4', 'Pré-ignição, total guardado, cil. 4', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '14CB': ['marcha', 'Marcha', '', d => A(d), 0, 1, 0, 15, 'suposição'],
  '1282': ['egt', 'Escape na saída do motor', '°C', d => W(d) / 50 - 193.93, 0, 2, -40, 1110, 'suposição'],
  '128A': ['tcomb', 'Combustível', '°C', d => A(d) * .75 - 48, 0, 1, -40, 140, 'suposição'],
  '1722': ['pi1', 'Pré-ignição, cil. 1', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '1725': ['pi2', 'Pré-ignição, cil. 2', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '1723': ['pi3', 'Pré-ignição, cil. 3', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '1724': ['pi4', 'Pré-ignição, cil. 4', 'x', d => W(d), 0, 2, 0, 60000, 'suposição'],
  '171A': ['fc1', 'Mistura, cil. 1', '×', d => W(d) / 8192, 2, 2, .5, 1.5, 'suposição'],
  '171D': ['fc2', 'Mistura, cil. 2', '×', d => W(d) / 8192, 2, 2, .5, 1.5, 'suposição'],
  '171B': ['fc3', 'Mistura, cil. 3', '×', d => W(d) / 8192, 2, 2, .5, 1.5, 'suposição'],
  '171C': ['fc4', 'Mistura, cil. 4', '×', d => W(d) / 8192, 2, 2, .5, 1.5, 'suposição'],
  '136E': ['came', 'Comando de admissão: real', '°', d => S(d) / 125, 0, 2, -90, 90, 'confirmado'],
  '1373': ['camp', 'Comando de admissão: pedido', '°', d => S(d) / 125, 0, 2, -90, 90, 'confirmado'],
  // Em 31/12 bateu com o 24FC e com a porcentagem comum (2F): 29,0 L, 28,8 L e 57,6% de 50 L.
  '14B4': ['litros', 'Combustível no tanque', 'L', d => W(d) / 100, 1, 2, 0, 80, 'confirmado'],
  '11BD': ['oleo', 'Óleo do motor', '°C', d => W(d) / 10 - 273.1, 0, 2, -40, 170, 'suposição'],
};
// Códigos que a base conhece e que valem perguntar com o motor desligado. Só leitura.
const MAPA = '028D 1000 1001 1002 1008 100B 100D 1010 1017 1018 101A 101B 101C 1023 1024 1026 1028 1029 102A 102B 102C 102E 1033 103C 1048 104B 1056 1057 1059 105A 105D 1063 1064 1065 1069 106B 107D 108C 108F 1092 1093 1097 109B 109C 109E 10A0 10A2 10A4 10A5 10A6 10A7 10A8 10BE 10C2 10CA 10D0 10D1 10D5 10D8 10DC 10DD 10DF 10E0 10E2 10E3 10E4 10E5 10E6 10E9 10EA 10EB 10EC 10F2 10F4 10F5 10F6 10F7 10F8 10FA 10FB 1100 1102 1104 1105 1108 1109 110A 110E 1111 1114 1116 1117 1118 111B 111C 111E 1123 1124 1125 1126 1127 1128 1129 112A 112B 112C 112D 112E 112F 1130 1132 1133 1134 1135 1136 1137 1138 1139 113A 113B 113E 1140 1141 1146 1147 1148 1149 114A 114C 114F 1150 1151 1152 1160 1161 1169 116A 1175 1177 117D 117E 1181 1184 1185 1186 1187 1189 118A 118B 118C 118E 118F 119D 11A0 11A3 11A4 11A6 11A9 11AB 11AC 11AD 11B5 11B8 11B9 11BA 11BB 11BC 11BD 11C8 11C9 11CC 11CD 11CE 11CF 11D0 11D1 11D2 11D4 11D5 11D7 11DA 11DC 11DD 11DF 11E0 11EE 11EF 11F0 11F2 11FF 1200 1201 1202 120E 120F 1210 1211 1212 1213 1216 1219 121A 121C 121D 121F 1221 1222 1223 1224 1225 1230 1231 1272 127B 127D 1282 128A 128C 1290 1291 1298 1299 12B0 12C7 12C8 12FC 130D 1312 1313 1314 1334 133B 133F 1340 1341 1356 136C 136D 136E 1371 1372 1373 137A 1385 138A 138B 138C 138D 139C 13A0 13A1 13A2 13A3 13A4 13A5 13A6 13A7 13A8 13A9 13AA 13AB 13AC 13AD 13AE 13AF 13B8 13CD 13F2 13F3 13F4 13F5 13F6 13F7 13F8 13F9 13FA 13FC 13FD 1421 146E 1473 1474 1479 147A 147D 147F 1480 1482 1483 1486 1488 1489 148B 148D 148E 148F 1490 149E 14A1 14B4 14C7 14C8 14CB 14CF 14D0 14D1 14F7 14F8 14F9 1503 1504 1507 1509 1511 1512 1513 1519 155A 155B 155C 159F 15A4 15AA 15B7 15B9 15BD 15C0 15C1 15C7 15CA 15CB 15CC 15CD 15CF 15D0 15D1 15D4 15E7 1610 1626 1631 1632 1633 1644 166D 166E 167E 167F 16BA 16BB 16BE 16C5 16EC 16ED 16EE 16F3 16F4 1710 1711 1712 1713 1715 1716 1717 1718 171A 171B 171C 171D 1722 1723 1724 1725 173A 1740 1743 174A 174B 1755 1779 177B 177D 177E 1780 1798 179C 179E 17F4 1800 180A 1813 1814 181A 18CC 195D 197C 1A6C 1AB8 1AD7 1AF9 1AFA 1AFB 1B02 1B04 1B0E 1B11 2000 2002 2003 2004 2006 2007 200A 200B 200C 200D 2017 2019 201D 201E 2021 2023 2025 2027 2028 2029 202A 202B 202C 202E 202F 2032 2037 203E 203F 2046 2047 2048 2049 204A 204B 204C 2050 2055 2056 2065 2069 206A 206E 207B 2097 209A 209B 209C 20A0 20A1 20A2 20A3 20BB 20C2 20DA 2100 2101 2122 21C1 24FC 25CD 25CF 25D0 2682 276D 2904 291D 291E 291F 2920 2926 2927 2929 292B 2930 2932 2935 293B 293E 293F 2949 294A 295B 295C 295D 2966 2967 2968 2969 296F 2976 2998 2999 299B 299C 299D 299E 29B1 29C7 29D1 29D4 2AE1 2AE2 2AE3 2AE9 2BC0 2CD8 3804 381D 392A 393C 394F 395E 3960 3961 3962 3963 3996 3997 3999 399F 39A2 39A3 39A4 39A5 39A6 39A9 39BC 39E9 39FB 39FC 39FD 39FE 39FF 3D01 3D73 3D74 3D77 3D7E 3E70 3EA6 3EA7 3EA8 3EA9 3EAB 3EAC 3EDE 3F41 3F42 3F43 3F44 3F45 3F46 3F47 3F48 3F4F 3F68 3FE4 4056 40CE 40D5 40E2 40E4 412A 414E 414F 417B 417D 417F 4181 4183 4185 4187 4189 4267 4268 426B 426C 426D 426E 4270 4286 430E 432B 432F 4336 4367 437C 437E 437F 4380 4381 4384 4417 4418 4419 441A 441C 441D 445A 4460 4490 44BB 4649 46B1 46D4 46E1 4E48 4E49 4E4A 4E51 4E52 4E53 4E70 4F3F 4F70 4F97 4FBE 4FF5 5149 516C 51A0 51D4 51D6 51D8 523B 5847 5849 584B 584D 5851 58D1 F406 F407 F40C F40D F41F F421 F42F F430 F431 F433 F43C F442 F446 F449 F44A FE47'.split(' ');
const SIGNIF = { P0300: 'falha de ignição em vários cilindros', P0301: 'falha de ignição no cilindro 1', P0302: 'falha de ignição no cilindro 2', P0303: 'falha de ignição no cilindro 3', P0304: 'falha de ignição no cilindro 4', P0087: 'pressão de combustível baixa', P0088: 'pressão de combustível alta', P0171: 'mistura pobre', P0172: 'mistura rica', P0234: 'pressão do turbo acima do pedido', P0299: 'pressão do turbo abaixo do pedido', P0568: 'sinal do botão do piloto automático', P1647: 'codificação não bate entre os módulos', P190D: 'bomba de água do intercooler', P0444: 'circuito da válvula de purga aberto', P0420: 'catalisador com baixa eficiência' };
const MODULOS = [['7E0', '7E8', 'Motor'], ['7E1', '7E9', 'Câmbio'], ['712', '77C', 'Direção elétrica'], ['70C', '776', 'Coluna de direção'], ['713', '77D', 'Freios e estabilidade'], ['715', '77F', 'Airbag'], ['70E', '778', 'Elétrica da carroceria'], ['710', '77A', 'Central de comunicação'], ['714', '77E', 'Painel'], ['746', '7B0', 'Ar-condicionado'], ['732', '79C', 'Chave e acesso'], ['731', '79B', 'Trava da coluna'], ['773', '7DD', 'Multimídia'], ['70A', '774', 'Sensor de estacionamento'], ['74A', '7B4', 'Porta do motorista'], ['74B', '7B5', 'Porta do passageiro']];
const TIPO = { '00': '', '02': 'falha geral de sinal', '04': 'falha interna do módulo', '11': 'curto com o terra', '12': 'curto com o positivo', '13': 'circuito aberto', '14': 'curto com o terra ou circuito aberto', '15': 'curto com o positivo ou circuito aberto', '16': 'tensão baixa', '17': 'tensão alta', '1C': 'tensão fora da faixa', '29': 'sinal inválido', '2F': 'sinal falhando', '31': 'sem sinal', '49': 'falha eletrônica interna', '4B': 'superaquecimento', '54': 'falta de calibração', '55': 'não configurado', '62': 'sinais não batem', '64': 'sinal implausível', '81': 'dado inválido recebido', '82': 'mensagem travada', '83': 'mensagem com erro', '87': 'mensagem não chegou', '88': 'rede desligada', '92': 'funcionamento incorreto', '94': 'funcionou sem comando', '96': 'falha interna da peça', '98': 'superaquecimento' };
const NOMES = { U0100: 'sem comunicação com o motor', U0101: 'sem comunicação com o câmbio', U0121: 'sem comunicação com os freios', U0126: 'sem comunicação com o sensor de ângulo do volante', U0131: 'sem comunicação com a direção elétrica', U0140: 'sem comunicação com a elétrica da carroceria', U0151: 'sem comunicação com o airbag', U0155: 'sem comunicação com o painel', U0212: 'sem comunicação com a coluna de direção', U0416: 'dado inválido do controle de estabilidade', U0420: 'dado inválido da direção elétrica', U0428: 'dado inválido do ângulo do volante' };
const RAPIDO = ['0C', '0B', '0D', '0E', '11', '23'], MEDIO = ['34', '24', '44', '06', '42', '59', '49'];
const LENTO = ['05', '0F', '46', '07', '52', '33'], LENTO2 = ['01', '3C', '43', '5C', '04', '0A'];
const IDENT = ['F187', 'F189', 'F19E', 'F197']; // peça, versão e nome do módulo do motor
// Trava: só comandos de leitura e de configuração do próprio leitor saem daqui.
const PODE = /^(ATZ|ATI|ATE0|ATL0|ATS0|ATH0|ATAT1|ATSP0|ATDPN|ATRV|ATSH7E0|01([0-9A-F]{2}){1,6}[1-9A-F]?|22([0-9A-F]{4}){1,3}|06A[0-5]|03|07|0A|0904|0906|2314[0-9A-F]{8}10|1902(0D|FF)|ATSH7[0-9A-F]{2}|3E00|ATH1|ATCF700|ATCM700|ATST[0-9A-F]{2}|ATCRA7[0-9A-F]{2}|ATFCSH7[0-9A-F]{2}|ATFCSD300000|ATFCSM[01]|ATAR)$/;

// Junta a resposta em bytes, com uma linha ou com vários quadros ("00E", "0:…", "1:…").
function bytes(r) {
  const ls = r.split(/[\r\n]+/).map(l => l.replace(/\s/g, '').toUpperCase()).filter(Boolean);
  let h;
  if (ls.some(l => /^[0-9A-F]:/.test(l))) {
    h = ls.filter(l => /^[0-9A-F]:/.test(l)).map(l => l.slice(2)).join('');
    const n = ls.find(l => /^[0-9A-F]{3}$/.test(l)); if (n) { if (h.length < parseInt(n, 16) * 2) return null; h = h.slice(0, parseInt(n, 16) * 2); }
  } else h = ls.find(l => /^(41|46|62)[0-9A-F]+$/.test(l)) ?? '';
  return /^([0-9A-F]{2})+$/.test(h) ? h.match(/../g).map(x => parseInt(x, 16)) : null;
}
const dados = (r, pid) => { const b = bytes(r); return b && b[0] === 0x41 && b[1] === parseInt(pid, 16) ? b.slice(2) : null; };
// Cada teste vem em 9 bytes: monitor, teste, unidade, valor(2), mínimo(2), máximo(2). 0C = ciclo atual.
function ignicao(r, n) {
  const b = bytes(r); if (!b || b[0] !== 0x46) return null;
  for (let i = 1; i + 9 <= b.length; i += 9) if (b[i] === 0xA1 + n && b[i + 1] === 0x0C) return W(b, i + 3);
  return null;
}
function codigosDe(r, resp) {
  if (/NO DATA/.test(r)) return [];
  const ls = r.split(/[\r\n]+/).map(l => l.replace(/\s/g, '').toUpperCase());
  const h = ls.some(l => /^\d:/.test(l)) ? ls.filter(l => /^[0-9A-F]:/.test(l)).map(l => l.slice(2)).join('') : ls.find(l => l.startsWith(resp)) || '';
  if (!h.startsWith(resp)) return null;
  const n = parseInt(h.slice(2, 4), 16), c = [];
  for (let i = 0; i < n; i++) { const x = h.slice(4 + i * 4, 8 + i * 4); if (x.length < 4) break; const a = parseInt(x[0], 16); c.push('PCBU'[a >> 2] + (a & 3) + x.slice(1)); }
  return c;
}
function leDtc(r) {
  const ls = r.split(/[\r\n]+/).map(l => l.replace(/\s/g, '').toUpperCase()).filter(Boolean); let h = '';
  if (ls.some(l => /^[0-9A-F]:/.test(l))) { h = ls.filter(l => /^[0-9A-F]:/.test(l)).map(l => l.slice(2)).join(''); const n = ls.find(l => /^[0-9A-F]{3}$/.test(l)); if (n) { if (h.length < parseInt(n, 16) * 2) return null; h = h.slice(0, parseInt(n, 16) * 2); } }
  else h = ls.find(l => l.startsWith('5902')) ?? '';
  if (!h.startsWith('5902')) return null;
  const o = []; for (let i = 6; i + 8 <= h.length; i += 8) { const c = h.slice(i, i + 6), e = parseInt(h.slice(i + 6, i + 8), 16), a = parseInt(c.slice(0, 2), 16); if (!parseInt(c, 16)) continue; o.push({ c: 'PCBU'[a >> 6] + (a >> 4 & 3) + c[1] + c.slice(2, 4), t: c.slice(4), cru: c, agora: !!(e & 1), conf: !!(e & 8) }); }
  return o;
}
// Na leitura completa, número baixo é numeração própria da VW: não vira letra P, C, B ou U.
// Os três do motor foram casados com os prints antigos do carro e com a leitura comum.
const NUMVW = { '0042FD': 'P1647', '0049BB': 'P0568', '00108C': 'P0444' };
const internoVW = x => parseInt(x.cru.slice(0, 2), 16) < 0x40 || /^FFFF/.test(x.cru);
function dizDtc(x, nome) {
  const vw = nome === 'Motor' && NUMVW[x.cru]; if (vw) return vw + ': ' + SIGNIF[vw];
  if (internoVW(x)) return `Código interno da VW ${parseInt(x.cru, 16)} (${x.cru}), sem nome público`;
  const s = NOMES[x.c] ?? SIGNIF[x.c]; return x.c + (s ? ': ' + s : ', sem nome na nossa lista') + (TIPO[x.t] ? ' (' + TIPO[x.t] + ')' : '');
}
if (typeof module !== 'undefined') module.exports = { PID, DID, PODE, SIGNIF, MODULOS, MAPA, bytes, dados, ignicao, codigosDe, leDtc, dizDtc, internoVW, NUMVW };
