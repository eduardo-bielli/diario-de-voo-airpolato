## ⚠️ REGRA: nunca publicar sem autorização

- **Sempre perguntar antes de publicar** (Netlify, Supabase/Edge Functions ou app) em
  **qualquer** projeto — Air Polato, Air Locks ou futuros. O Eduardo testa em `localhost`
  antes e não quer risco de subir algo errado.
- Fluxo combinado: preparar/espelhar a pasta `deploy/`, rodar as validações, **avisar que está
  pronto para teste local** e aguardar o "pode publicar".
- Vale também para republicar função de e-mail sem pedir.
- Exceção: nada. Se estiver em dúvida, perguntar.



## 🚀 Próximos Passos (TODOs para o Futuro)
- [ ] **Monitoramento de Erros:** Adicionar um observador global (`window.onerror`) para capturar erros no navegador do usuário e salvar na tabela de `logs` do Supabase.
- [ ] **Refatoração Front-end (Otimização Mobile):** Substituir o loop `setInterval(verificarERenderizar, 500)` (na aba de Voos Mobile) por um `MutationObserver`.
- [ ] **Otimização de Boot (Cache-First):** Refatorar a inicialização do sistema para ler o `localStorage` e renderizar a tela instantaneamente (Stale-While-Revalidate), enquanto atualiza os dados do Supabase (Users e Agenda) em background, notificando a UI apenas se houver mudanças.


## 📱 Sessão de Melhorias Mobile e Ajustes Desktop (Novembro/2026)

Nesta sessão, o foco foi a modernização da interface mobile e a correção de bugs estruturais, sempre mantendo o isolamento via CSS (`@media (max-width: 850px)`) para não afetar o Desktop.

### 1. Página Início (Mobile)
- **Cards de Voo:** Redesenho estilo "boarding pass". Remoção do ícone de calendário confuso, alinhamento do PAX à direita e badges de aeronave com fundo transparente (cor da aeronave).
- **Cards de Aeronave:** Layout horizontal. Imagem (`125x115px`) à esquerda, status ("Em operação", etc.) logo abaixo da foto.
- **Grade de Horas:** Implementação de uma tabela 2x2 na parte inferior do card da aeronave: `Horas Totais`, `Horas no Ano`, `Disponíveis` e `Venc. CVA`.
- **Card "Atenção" (Alertas):** Integrado à Home mobile, escondido por padrão se não houver alertas. O filtro de 30/60/90 dias foi sincronizado via `localStorage` com o Dashboard Desktop.
- **Botão Dispensar (X):** Reduzido para `16x16px` com fundo cinza claro no mobile.

### 2. Página Agenda (Mobile)
- **Refatoração do `makeCardHtml`:** O código foi reescrito para usar o mesmo visual "boarding pass" da Home. **CRÍTICO:** A nova função não depende de `_esc` ou `_fmtDDMM` (funções que só existem na Home), evitando `ReferenceError` que travava os menus do sistema.
- **Tags de Status:** Inclusão de tags visuais (`EXTRA`, `MANUT.`, `TROCA DE HR`, `BLOQUEADA`) e remoção da tag de "Voo Regular".

### 3. Modal de Revisão de Voo (Mobile)
- **Layout:** Transformado em tela cheia com visual de app nativo (fundo cinza, cards brancos arredondados).
- **Inputs e Botões:** Inputs compactos (altura 34px-36px). Ocultação de campos redundantes ("Total do abastecimento" e "Valor do combustível gasto"). Botões "Cancelar" e "Confirmar" em formato pílula, centralizados.
- **Tanque B4 T/O:** O texto longo "Tanque confirmado na decolagem" virou "Tanque B4 T/O" apenas no mobile (via classes CSS ocultas). O campo de input foi travado em `65px` e o seletor L/LB ganhou regras para não ser esmagado.
- **Regra de Exibição de Combustível:** O preço médio é **sempre** exibido em `R$/L`, mas a quantidade e a ordem de exibição (L ou LB primeiro) respeitam a configuração da aeronave (`tanque_unidade`). A função `calcularValorCombGasto` foi ajustada para formatar números com milhar e ocultar decimais quando inteiros.

### 4. Página Agenda (Desktop)
- **Altura Dinâmica:** A lista de "Próximos Voos" (`.day-list__body`) recebeu altura dinâmica usando `clamp(400px, calc(100vh - 190px), 850px)`. Isso resolveu o problema do "fundo branco infinito" sem quebrar os menus ou a rolagem global da página.
- **Scroll Interno:** O scroll agora ocorre dentro do card de "Próximos Voos", mantendo o calendário fixo.

### ⚠️ Aprendizados e Regras de Ouro Atualizadas
- **NUNCA usar Regex genérico/destrutivo** para substituir funções inteiras. Isso quebrou o arquivo durante a sessão. Usar sempre `start_marker` e `end_marker` com recorte de string (`c[:start] + new + c[end:]`).
- **Isolamento de CSS:** Ao criar regras que usam `display: flex` ou altura (`height`), usar `:not([hidden])` se a página for controlada pelo Router. Caso contrário, a página "flutua" sobre as outras e quebra os cliques do menu.
- **Backups Locais:** A criação de backups `.bak-...` antes de cada alteração grande salvou o projeto de perdas irreversíveis.

## 🛡️ Monitoramento e Segurança (Novembro/2026)
- **Monitoramento Global (`window.onerror`):** O sistema agora possui um "vigia" que captura erros de JavaScript (síncronos e Promises) e envia silenciosamente para a tabela `logs` do Supabase. Há um limite de 5 erros por sessão para proteger o egress.
- **Destaque em Registros:** A tela de "Registros" agora pinta as linhas de erro de JS com fundo vermelho claro (`#fef2f2`), borda vermelha e ícone 🚨, facilitando a identificação visual imediata.
- **Filtro de Pilotos (Novo Voo):** Ao selecionar uma aeronave, a lista de P1/P2 é automaticamente filtrada para exibir apenas os pilotos escalados para aquela aeronave (lendo de `dv.tripulacao.v1`).
- **Disponibilidade Inteligente:** O modal de disponibilidade abre limpo (sem pré-seleção) ao clicar no dia. Permite múltiplos eventos no mesmo dia (ex: Treinamento + Revalidação) e a função `pilotoIndisponivel` agora bloqueia e alerta a agenda caso um piloto esteja em revalidação.

## 🚀 Próximos Passos (Backlog)
- [ ] **Alerta de Erros via E-mail/Telegram:** Configurar um Database Webhook no Supabase para notificar o admin sempre que um novo log do tipo `erro_js` cair na tabela.
- [ ] **Exportação de Dados (Integração):** Desenhar a API (Edge Function) ou formato XLSX para enviar voos executados ao sistema da empresa.

## 🔑 Decisão: Tipo ICAO (ANAC) como chave canônica para Troca de Horas
- **Cadastro obrigatório:** toda aeronave precisa do campo `tipo_icao_anac` (4 caracteres, ex: `B350`, `PC12`, `TBM7`).
- **Nome comercial livre:** o usuário pode cadastrar "TBM Lindo", "King Air do João", etc. O sistema não se importa com o nome — usa o `tipo_icao_anac` para casar modelos.
- **Fonte de verdade:** o usuário consulta o código no portal da ANAC → https://aeronaves.anac.gov.br/aeronaves/ (campo "Tipo ICAO" em Detalhes Técnicos). Adicionar um link "Consultar na ANAC" ao lado do campo no modal de cadastro.
- **Validação:** 4 caracteres alfanuméricos. Bloquear o cadastro se o campo estiver vazio ou com formato inválido.
- **Fonte é a ANAC, não a ICAO global:** em casos como o TBM 960, a ANAC classifica como `TBM7` (não `TBM9`, que é a classificação FAA). Para um sistema brasileiro, ANAC manda.
- **Envelope de transferência (futuro hub):** leva `company_id` + `prefixo` + `tipo_icao_anac` + `nome_comercial`. B vê o nome, mas o sistema casa pelo `tipo_icao_anac`.
- **Válvula de escape (acordos entre empresas):** o botão de vinculação manual (`vinculado_a`) continua existindo. Ex: se A tem `PC12` e B tem `TBM7`, o admin de B pode vincular `PC12 → TBM7` com taxa `1.0`. A partir daí, toda transferência de `PC12` é convertida automaticamente em débito de `TBM7` no lado de B.
- **Caso especial `ZZZZ`:** aeronaves não homologadas/experimentais usam `ZZZZ` na ANAC. O cadastro aceita, mas a transferência automática por ICAO é bloqueada — exige vinculação manual.

## 🗺️ Mapeamento inicial das aeronaves em teste
| Aeronave | Empresa | Modelo Comercial | Tipo ICAO (ANAC) |
|---|---|---|---|
| PS-LKS | Air Locks | King Air 360 | `B350` |
| PS-STA | Air Polato | Pilatus PC-12 | `PC12` |
| (TBM) | Air Polato | TBM 960 | `TBM7` |

## 🔄 Transferência de Horas entre Empresas (Decisão Final - Nov 2026)

**Princípio:** O credor cria o link e envia o envelope. O devedor recebe e aplica. Nada é apagado, sempre estorno.

**Regras:**
- Mesmo ICAO: automático (sem link manual)
- ICAO diferente: credor cria link, envia envelope
- Devedor quer zerar: pede ao credor, que cria e envia
- Apagar crédito/débito: bloqueado, sempre estorno
- Envelope: sempre gerado, sem atalho de compensação
- Aviso "consulte empresa X": etiqueta de boa educação (não funcional)
- Conflito: impossível (só o credor cria)
- Chave canônica: modelo_credito_icao / modelo_debito_icao
- Nome no relatório: usa cadastro local, fallback para nome do envelope

**Envelope contém:** envelope_id, transfer_id, from/to_company, link (modelo_credito_icao, modelo_debito_icao, taxa, minutos), totais por modelo (credito_min, debito_min), snapshot (lista de entradas com id/tipo/minutos/origem/criado_em), hash SHA-256, assinatura HMAC.

**Validação ao receber:** valida assinatura + envelope_id (idempotência) + compara totais (por ICAO). Se bater, aplica. Se divergir: mostra diff + 3 opções (sincronizar com A / rejeitar / cancelar).

**Registro no ledger de B:** opção γ — registra +Xh modelo_debito e -Yh modelo_credito (saldo líquido 0, mas histórico mostra).

**Temporalidade:** vincular = converte saldo + aplica futuras; desvincular = saldo fica, futuras isoladas; vincular→desvincular→revincular = idempotente (só a 1ª conversão efetiva ocorre).

**Fases:**
- 0 (prep): migrar link para ICAO
- 1 (exportar): gerar envelope + salvar no hub (ou local + email)
- 2 (importar): receber + validar + preview + aplicar
- 3 (hub): tabelas hub_envelopes, hub_transfers, hub_audit + Edge Functions

**TODO futuro:** botão de abatimento; hub central; alerta de erro por email via Database Webhook.

## 🏢 Identidade da Empresa (Troca de Horas) — Decisão Final

**Invariantes (regras que o código precisa respeitar sempre):**

- **`id` é imutável.** Uma vez criado, nunca muda. Editar a empresa (nome, CNPJ, contato, logo, modelos) **não reescreve** o `id`.
- **`id` nunca é exibido ao usuário final.** Só em telas técnicas (auditoria, export, debug). Usuário vê `nome`.
- **Créditos, débitos, links e envelopes referenciam o `id`, nunca o `nome`.** Rename (mudança de nome/CNPJ) preserva o `id` e todo o histórico.
- **`id` é único.** Empresas novas usam `crypto.randomUUID()` (com fallback para `Date.now().toString(36) + random`). Empresas antigas (formato `th-e-\d{13}` de timestamp) continuam válidas — não precisam ser migradas porque já são únicas na prática, e migrar quebraria referências em créditos/débitos/links.
- **Snapshot de nome é guardado** em créditos/débitos de transferência para auditoria (vê o nome da época, não o atual). Relatórios mostram o nome atual + tooltip com histórico.

**Edge cases (decisão para o futuro):**
- **Rename:** `id` fica, `nome`/`cnpj` mudam. Registrar em `logs` (`"empresa X renomeada de 'A' para 'B'"`).
- **Merge (AMAGGI compra XYZ):** usar `parent_id` na empresa filha apontando para a mãe. Histórico preservado, operacionalmente são "uma empresa". Não mover créditos/débitos (perde rastreabilidade).
- **Split (AMAGGI se divide em Agro + Logística):** criar duas empresas com `id` novo + `parent_id` apontando para a original. Créditos/débitos antigos ficam na original (agora "mãe").

**Estado atual (auditoria Nov/2026):**
- 2 empresas, 10 lançamentos, 1 link, 5 modelos
- ✅ Sem IDs duplicados
- ✅ Sem lançamentos órfãos
- ✅ Sem links órfãos
- ✅ Todos os modelos têm ICAO
- ⚠️ 2 empresas com formato antigo de ID (`Date.now`) — esperado, não migrar
- ⚠️ 2 empresas sem CNPJ (AMAGGI, Teste) — opcional preencher via UI

**Fix aplicado (Nov/2026):** `id` de empresa nova trocado de `"th-e-" + Date.now()` para `"th-e-" + crypto.randomUUID()`. Backup: `teste-cache.html.bak-fix-company-id` em ambos os projetos.

## 📤 Fase 1 — Envelope de Transferência (Implementada Nov/2026)

### Princípio
O credor cria o link e gera o envelope. O devedor recebe e aplica. Nada é apagado — sempre estorno.

### Regras implementadas
- Mesmo ICAO: automático (sem link manual)
- ICAO diferente: credor cria link via "Aeronaves diferentes"
- Envelope carrega apenas lançamentos pendentes (enviado: false) da empresa selecionada
- Cada lançamento vai em um único envelope (campo envelope_id)
- Código único: TH-YYYY-XXXXXX (ex: TH-2026-VT5YQG)
- Hash SHA-256 calculado no momento da geração

### Estrutura do envelope
- envelope_id, transfer_code, schema_version
- from_company: tenant_id, name, logo
- to_company: empresa_id, name, cnpj, logo
- items: [{ id, tipo, modelo, modelo_icao, minutos }]
- links_aplicados: [{ link_id, modelo_credito_icao, modelo_debito_icao, taxa }]
- totais: { ICAO: { credito_min, debito_min } }
- hash (sha256), signature (TODO), created_at

### Fluxo implementado
1. Admin seleciona empresa no filtro
2. Bolinha indica estado: verde (tudo enviado) / amarela (tem pendente) / cinza (sem empresa ou sem lançamento)
3. Botão Enviar gera envelope com pendentes, abre modal com código + resumo
4. Botão Histórico lista envelopes já gerados (re-download)
5. Botão Receber é stub (Fase 2)
6. Botões/bolinha escondidos quando empresa não tem lançamento

### Alterações no código
- Migração: campo enviado, envelope_id, enviado_em, modelo_icao nos 10 lançamentos existentes
- Novos lançamentos: nascem com esses 4 campos + UUID (não mais Date.now)
- Função gerarEnvelope(empId): filtra pendentes, agrupa por ICAO, calcula hash, salva em dv.trocaHoras.envelopes.v1, marca enviado: true
- Modal injectModalEnvelope(): código + resumo + Copiar + Baixar JSON + Fechar
- abrirHistoricoEnvelopes(empId): lista de envelopes com re-download
- atualizarStatusEnvelope(): calcula bolinha e mostra/esconde botões

### Storage keys novos
- dv.trocaHoras.envelopes.v1 (array de envelopes gerados)
- dv.trocaHoras.v1.bak-pre-migracao-envelope (backup)

### Fase 2 (próxima)
- Receber envelope: modal para colar código/upload JSON
- D3: bloqueio total se envelope.to_company nao for a empresa logada
- Validacao: hash + idempotencia (envelope_id ja aplicado?)
- Preview: mostra itens antes de aplicar
- Aplicar: cria espelhos invertidos (enviado: true, origem: importacao, envelope_origem: TH-2026-XXXX)
- Divergencia: se totais nao batem, mostra lado a lado + 3 opcoes
- Sem envelope de retorno (ack) - recebimento implicito

### Cleanup (futuro)
- Dados de teste criados em 06/11/2026 precisarao ser removidos
- Script: filtrar por criado_em >= data_ancora, backup antes, confirmacao dupla

## App nativo offline-first (somente mobile/Capacitor — a web não muda)

Mesma implementação do repositório Air Locks (código idêntico, só troca a marca):
`window.DV_NATIVE` + `window.DV_BOOT_LOCAL`, boot instantâneo lendo só o cache local,
`Auth.hidratarLocal()` (login offline com sessão + perfil em `dv.auth.perfil.v1`),
banner "⚠ Offline — dados podem estar desatualizados", atualização em segundo plano
(`DVOffline.atualizarEmSegundoPlano`: Agenda/Início primeiro, depois os demais),
e fila offline de Comprovantes (PDF no IndexedDB `dv-offline`/`comprovantes_pdf`,
`pendente_envio: true`, envio automático via `enviarPendentes()` quando a conexão volta).
Detalhes completos na seção equivalente do `PROJECT-CONTEXT.md` do Air Locks.

## Ciclo/Ano multi-ciclo e tripulação (Dez/2026)

Mesma implementação do repositório Air Locks (código idêntico, só troca a marca):
- **Ciclo/Ano**: vários ciclos por ano (chaves `"YYYY-N"`), migração automática do formato antigo
  `"YYYY"`, fechar ciclo com data de saída para manutenção + retorno (novo ciclo aberto automaticamente
  com os valores do anterior copiados e destacados até o usuário digitar por cima), virada de ano
  automática (sem destaque) + botão manual "Abrir ciclo {ano}" se o ciclo for excluído.
  Lançamentos de manutenção passam a usar `dv.manutencao.v1` com chave `aeroId::YYYY-N`.
- **Financeiro → Despesas da Tripulação**: dentro de cada mês a despesa mais nova aparece primeiro
  (`data` DESC, empate por `criado_em` DESC); botão "ocultar baixados (n)" por mês já existente.

Detalhes completos na seção "Ciclo/Ano multi-ciclo (Dez/2026)" do `PROJECT-CONTEXT.md` do Air Locks.
- **Manutenção**: seletores **Ano** + **Ciclo** (padrão "Ano todo (todos os ciclos)"), com o
  ciclo de cada lançamento preservado na gravação; relatórios PDF/Excel seguem o filtro da tela.
- **Custos por ano**: aviso ao abrir quando há mais de um ciclo aberto (risco de divergência nos
  valores dos voos).

Publicado no Netlify em 15/12/2026 17:25 (Netlify Drop, pasta `deploy/`): site
`www.airpolato.com.br` verificado com o mesmo SHA-256 de `deploy/index.html`
(`0157d784…`). Air Locks: `deploy/` atualizado no repo para envio manual.

## Correção da Manutenção (17/12/2026) — sincronizada do Air Locks, SEM o botão de fatura

Aplicado neste fork somente o commit `a5e5dd4` do Air Locks (correção da aba Manutenção + filtro
de crash falso de extensão). **O protótipo "🧾 Fatura do cartão" (Financeiro → Minhas despesas) NÃO
foi incluído no Air Polato** — confirmado: 0 ocorrências de `FaturaCartao`/`finTripFaturaBtn`,
`Air Polato` 11 / `Air Locks` 0.

- `Manutencao.carregarCiclo`: só regrava `dv.manutencao.v1` se o array mudou (abrir/focar/realtime
  não reenvia mais a cópia local antiga para a nuvem).
- `Manutencao.persistir`: mescla com `StoreCloud.load("dv.manutencao.v1")` antes de gravar — itens
  manuais lançados por outro usuário que só existem na nuvem são preservados; locais prevalecem no
  mesmo id; `removidosManuais` impede que exclusão manual da sessão volte pela mescla.
  (No Air Locks o problema apagou 2 lançamentos do Julio + 1 teste em 17/12; mesmo código existia aqui.)
- Monitor global: `ehErroDeExtensao()` ignora `window.onerror` com `chrome-extension://` (etc.) em
  url/mensagem/stack — era o "crash #/maintenance" falso causado por extensão do Chrome.
- Validado neste fork com `/tmp/dvtest/test_mt_merge_ap.py` (14/14: não regrava sem mudança; mescla
  preserva item da nuvem e mostra na tela; exclusão não ressuscita; filtro de extensão) e
  `/tmp/dvtest/test_mt_anociclo_ap.py` (44 PASS, 0 FAIL). `node --check` 28/28 blocos.
- Arquivos: `teste-cache.html`, `deploy/index.html`, `capacitor-app/www/index.html` e
  `capacitor-app/ios/App/App/public/index.html` (via `npx cap copy ios`) com SHA-256 `2b179753…`.
- **Publicado em 17/12/2026 ~12:36** — usuário enviou a pasta `deploy/` no Netlify; verificado em
  `https://www.airpolato.com.br`: arquivo idêntico ao `deploy/index.html` (1.803.281 bytes), com
  `removidosManuais`, sem `FaturaCartao`, 11× "Air Polato" / 0× "Air Locks".

## Sincronização com o Air Locks + ajustes exclusivos do Dashboard + ajuste de voos executados (21/12/2026)

Pedido do usuário: levar para o Air Polato o que estava pendente do Air Locks (**sem a fatura do
cartão**), incluindo o ajuste de "Voos executados" do Dashboard (que também vai para o Air Locks), e
aplicar **somente no Air Polato** dois ajustes no Dashboard: Vencimento CVA mostrando a data (em vez
dos dias) e Horas disponíveis mostrando apenas as horas disponíveis. Decisões confirmadas:
`sincronizacao = todos_sem_fatura`; `voos_calculo = ano_mais_ajuste` (trechos revisados do ano
corrente + ajuste manual do ano, zerando na virada do ano); `ajuste = quantidade de voos` (inteiro).
O relatório financeiro segue para ajustes posteriores do usuário.

### Sincronizado do Air Locks (patches aplicados limpos sobre o master deste fork)
- `62c25f2` — **Editar aeronave**: exibe "Quantidade no tanque" e lê quantidade/preço em pt-BR
  (`parseNumeroBR`, `acTanqueQtd` preenchido, preço preservado sem alteração, custo/hora).
- `3310ca6` — **Agenda → Editar voo**: reordenar trechos (↑/↓ mantendo data/hora na posição),
  inserir trecho no meio (+), travas em trechos revisados/continuação e aviso de rota.
- `c144c02` + `7da6d12` — **Financeiro → Aeronave**: data de início nos anuais (padrão validade − 1
  ano; sem validade, 01/01 do ano), data do lançamento nos mensais (padrão dia 01; recorrência repete
  o dia com trava no último dia do mês; renovação = nova validade − 1 ano), migração de legados e
  campos de valor aceitando pt-BR (`1.234,56`) e en-US (`1,234.56`) para R$ e US$, exibição pt-BR.
- `03063a4` — **Dashboard / Editar aeronave**: "Voos executados" do ano + **ajuste manual de voos
  executados** (ver abaixo; é o mesmo código do Air Locks).
- **NÃO sincronizado** (permanece exclusivo do Air Locks): fatura do cartão v2 (`680882d`). Neste
  arquivo: `FaturaCartao` 0, `finTripFaturaBtn` 0, `Air Locks` 0, `Air Polato` 13. Após a
  sincronização: `parseNumeroBR` 7, `trechoTravado` 6, `finItemDataInicio` 4, `acVoosAjuste` 4,
  `voosAjusteAno` 2, `voos_ajuste_manual` 6, `_menosUmAno` 9.

### Exclusivo do Air Polato — Dashboard desktop (`Aircraft.cardHTML`)
- **Vencimento CVA**: em vez de "X dias"/"Vencido há Xd", mostra a **data do vencimento**
  (`dd/mm/aaaa`, ex.: `10/10/2027`), derivada de `_al.cva.data`. As cores continuam indicando o
  status: vermelho (`var(--red)`, negrito) se vencido, amarelo (`var(--yellow)`, negrito) se dentro
  de `aviso_dias` (padrão 30), normal (`var(--text)`) caso contrário. O `title` (tooltip) mantém os
  dias: "Vence em N dias" / "Vence hoje" / "Vencido há Xd". Sem CVA/alerta → `—` como antes. No
  card do **Início mobile** já aparecia a data (inalterado). No Air Locks continua mostrando dias.
- **Horas disponíveis**: passa a mostrar **somente as horas disponíveis** (`Math.round(_rest) + "h"`,
  ex.: `70h`, `15h`, `-10h`), sem o " / limiteh" quando OK. Cores mantidas: vermelho se `<= 0`,
  amarelo se `<= aviso_horas` (padrão 20), normal nos demais. No Início mobile já era assim. No Air
  Locks continua `"Xh / limiteh"` quando OK.

### "Voos executados" com ajuste manual (mesmo código do Air Locks)
- Aeronave: novo mapa `voos_ajuste_manual` por ano (`{ "2026": 12 }`, inteiro ≥ 0), separado de
  `horas_ajuste_manual` (horas). Em **Editar aeronave**: campo `#acVoosAjuste` — **"Ajuste Manual
  (voos executados)"** — logo após o "Ajuste Manual" (horas); `openForm` preenche com o valor do ano
  corrente; `submitForm` grava `voos_ajuste_manual[ano]` (edição preserva outros anos; cadastro cria
  o mapa; só dígitos).
- `window.voosAjusteAno(aeronave, ano)` e `window.horasTotaisAeronave`: além dos totais históricos
  (`voos`, `voosEventos`), calcula `trechosAno`/`eventosAno` dos trechos revisados com `tr.data` no
  ano corrente (`window.anoCorrente()`) e retorna `voosAno`, `voosAnoEventos`, `voosAjuste`,
  `voosTexto = String(trechosAno + voosAjuste)` e `voosDetalhe` (ex.: "3 trechos executados em 2 voos
  em 2026 + 12 voos de ajuste manual"). Horas e totais não mudam. Vale para o card do Dashboard
  desktop e o card do Início mobile (mesma fonte); a página **Voos Executados** não muda (lista/conta
  os voos reais).
- Na virada do ano o contador zera (0 trechos do novo ano + 0 de ajuste), conforme pedido.

### Validação (Playwright, 0 pageerrors, 0 FAILS em todos)
- Air Polato — portados: `/tmp/dvtest2/ap/test_aero_tanque.py` **12 PASS**,
  `test_aero_tanque2.py` **7 PASS**, `test_agenda_trechos.py` **39 PASS**,
  `test_fin_aero_datas2.py` **55 PASS**; `/tmp/dvtest2/test_voos_ajuste.py` (AP) **22 PASS**.
- Air Polato — exclusivos do Dashboard: `/tmp/dvtest2/test_dash_alertas.py` **11 PASS** (CVA em
  data para 100 dias à frente / 10 dias / vencido há 5 dias com cores text/amarelo/vermelho e
  tooltips "Vence em 100 dias" / "Vence em 10 dias" / "Vencido há 5d"; Horas disponíveis `70h`
  (text), `15h` (amarelo), `-10h` (vermelho), sem "/ limite").
- Air Locks — exclusivos NÃO aplicados: rodando o mesmo teste no modo AL, o Dashboard continua com
  "100 dias"/"10 dias"/"Vencido há 5d" e "70h / 100h". Regressão no Air Locks após o campo novo:
  `test_aero_tanque.py` 12 PASS, `test_aero_tanque2.py` 7 PASS; `test_voos_ajuste.py` 22 PASS na AL.
- `node --check`: 28/28 blocos sem falhas neste fork. Arquivos espelhados: `teste-cache.html`,
  `deploy/index.html`, `capacitor-app/www/index.html` e `capacitor-app/ios/App/App/public/index.html`
  (via `npx cap copy ios`) com SHA-256 `9c48b828…` (1.824.703 bytes). **Não publicado** — enviar a
  pasta `deploy/` no Netlify quando o usuário autorizar. No Air Locks o ajuste de voos executados
  também está commitado e espelhado (`dbeb8a11…`), ainda não publicado.

### Publicação — Air Polato (21/12/2026 ~16:53, envio manual no Netlify)
Usuário enviou a pasta `deploy/` pelo Netlify Drop. Verificado `https://www.airpolato.com.br/`:
HTTP 200, 1.824.703 bytes, SHA-256 `9c48b828…` **idêntico** ao `deploy/index.html` local (diff vazio).
Marcadores no arquivo publicado: `Ajuste Manual (voos executados)` 1, `voos_ajuste_manual` 6,
`Vencimento CVA` 3, `trechoTravado` 6, `finItemDataInicio` 4; `FaturaCartao` 0, `Air Locks` 0,
`Air Polato` 13. Inclui a sincronização sem fatura, os ajustes exclusivos do Dashboard (CVA em data,
Horas disponíveis só as horas) e o ajuste manual de Voos executados.
**Air Locks ainda não publicado** nesta rodada — usuário vai fazer mais ajustes antes do envio.

### Ajuste exclusivo Air Polato — Troca de Pneus no Dashboard e em Editar aeronave (22/12/2026)

Pedido do usuário (somente Air Polato): no Dashboard, abaixo de **Vencimento CVA / Horas disponíveis**,
incluir uma linha divisória e o bloco **Troca de Pneus** com Data última troca, Pousos, Valor (R$) e
Pousos (novo). Cadastro em **Aeronaves → Editar aeronave**, antes de **Aparência**. Confirmações do
usuário: Pousos (novo) = **Pousos (base cadastrada) + trechos revisados desde a última troca
(inclusive a data) + ajuste manual**; **1 trecho revisado = 1 pouso**; ajuste manual via **campo no
formulário**; ao salvar uma **nova Data última troca o ajuste manual é zerado**.

- **Dados na aeronave (`dv.aircraft.v3`)**: novos campos opcionais
  `pneus_data_ultima_troca` (ISO `YYYY-MM-DD` ou `null`), `pneus_pousos_base` (inteiro ou `null`),
  `pneus_valor` (número em R$ ou `null`) e `pneus_ajuste_pousos` (inteiro ≥ 0, padrão 0). São
  preservados no `persist()` e sincronizados junto com a aeronave (mesmo objeto/store).
- **Helper global `window.pousosPneusInfo(aeronave)`** (em `teste-cache.html`, junto às funções de
  horas/voos): conta trechos com `revisao.status === "concluido"` da aeronave (tail normalizado
  trim/uppercase) cujo `tr.data` (YYYY-MM-DD) seja **>=** `pneus_data_ultima_troca`; se não houver
  data cadastrada, conta todos os revisados. `pousosNovo = pneus_pousos_base + revisados + pneus_ajuste_pousos`.
  Retorna `configurado, dataISO, dataTxt (dd/mm/aaaa ou —), pousosBase, pousosBaseTxt,
  valorTxt (Fmt.money ou —), ajuste, revisados, pousosNovo, pousosNovoTxt (— se nada cadastrado),
  detalhe` (detalhe usado no `title`). Sem dados cadastrados → `configurado=false` e textos `—`.
- **Dashboard (`cardHTML`)**: após o `<dl class="aircraft-card__costs">` (Manutenção do ciclo, Preço
  médio comb., Vencimento CVA, Horas disponíveis), novo bloco `[data-pneus-block]` com
  `border-top:1px solid var(--line); margin-top:12px; padding-top:12px` (mesma linha divisória do
  topo do bloco de custos), título **Troca de Pneus** (maiúsculas discretas) e grid 2 colunas:
  - Data última troca (`[data-pneus-data]`) | Pousos (`[data-pneus-base]`)
  - Valor (`[data-pneus-valor]`, `R$ ...`) | Pousos (novo) (`[data-pneus-novo]`, cor `var(--accent)`
    quando configurado, `var(--muted)` com `—` quando vazio; `title` com o detalhe base + revisados + ajuste).
- **Editar aeronave (`aircraftModal`)**: nova `<div class="settings-section" id="acPneusSection">`
  **antes de Aparência** com h3 **Troca de Pneus** e campos: `acPneusData` (date, Data última troca),
  `acPneusPousos` (number, Pousos), `acPneusValor` (text decimal, Valor da troca (R$), aceita
  `12.000,50` via `parseNumeroBR("preco")`), `acPneusPousosNovo` (readonly, Pousos (novo) calculado
  ao vivo) e `acPneusAjuste` (number, Ajuste manual de pousos). Hint explica a fórmula e que nova data
  zera o ajuste. `openForm` preenche os campos, guarda `__pneusDataOriginal`/`__pneusAjusteOriginal`,
  liga `_atualizarPneusForm` (preview ao vivo ao mudar data/pousos/ajuste/tail) e ao mudar a data
  para diferente de uma data já cadastrada limpa o campo Ajuste manual e marca como não alterado.
  `submitForm` (edição e criação) salva os 4 campos; na edição, se a data mudou e o usuário não
  digitou um novo ajuste (`__pneusAjusteAlterado=false`), grava `pneus_ajuste_pousos = 0`; se
  digitou um novo ajuste depois da nova data, salva o novo valor. Salvar sem mudar a data mantém o
  ajuste.
- **Validação (0 pageerrors, 0 FAILS)**: novo `/tmp/dvtest2/ap/test_pneus_airpolato.py` **20 PASS**:
  Dashboard PS-LKS com base 1.200, valor R$ 12.500,50, data 10/12/2026, 3 trechos revisados desde
  10/12 (ignora 09/12, pendente 12/12 e PS-STA) + ajuste 3 = **Pousos (novo) 1.206**; PS-STA sem
  cadastro mostra `—`; linha divisória 1px solid + margens/padding conferidos; bloco vem após
  Vencimento CVA/Horas disponíveis; seção antes de Aparência com os 5 campos; preenchimento
  (12.500,50/1.206/3); preview ao vivo (1300→1306; ajuste 5→1208); mudar data para 11/12 zera ajuste
  e recalcula 1.202 (2 revisados >=11/12), salva ajuste 0 e Dashboard atualiza; salvar sem mudar data
  mantém ajuste 4; mudar data para 09/12 e digitar ajuste 7 salva 7 e mostra 1.211 (4 revisados + 7).
  Regressões Air Polato: `test_aero_tanque.py` 12, `test_aero_tanque2.py` 7,
  `test_agenda_trechos.py` 39, `test_fin_aero_datas2.py` 55 — todos PASS; `node --check` 28/28.
  **Não publicado** (Air Polato continua na versão publicada anterior até envio manual do deploy);
  Air Locks intocado neste ajuste.

### Correção — Troca de Pneus: campo "Pousos" é apenas referência, não soma em Pousos (novo) (22/12/2026, Air Polato)

Esclarecimento do usuário: o valor informado em **Pousos** é um valor **fixo de referência** (ex.:
odômetro/registro da troca) e **não soma** com **Pousos (novo)**.

- **`window.pousosPneusInfo`**: `pousosNovo = revisados + ajuste` (removido `pousosBase` da soma).
  `pousosBase` continua retornado/apresentado como referência (`pousosBaseTxt`), assim como
  `dataTxt` e `valorTxt`. O tooltip (`detalhe`) agora mostra "Pousos (referência): X · trechos
  revisados desde a última troca: N + ajuste manual: M = Pousos (novo): Z". A contagem de trechos
  revisados continua sendo desde `pneus_data_ultima_troca` inclusive (1 trecho concluído = 1 pouso).
- **Hint do formulário**: atualizado para "Pousos é apenas um valor de referência (não soma no novo).
  Pousos (novo) = trechos revisados desde a data da última troca (inclusive) + ajuste manual. Ao
  salvar uma nova Data última troca, o ajuste manual é zerado." O campo `Pousos` continua editável
  (valor fixo/referência), `Pousos (novo)` continua readonly e calculado ao vivo; alterar `Pousos`
  não altera o preview.
- **Validação**: `/tmp/dvtest2/ap/test_pneus_airpolato.py` **20 PASS** — base 1.200 exibida como
  referência; 3 trechos revisados >= 10/12 + ajuste 3 = **Pousos (novo) 6**; alterar Pousos para
  1300 mantém novo 6; ajuste 5 → novo 8; nova data 11/12 zera ajuste e mostra novo 2 (2 revisados);
  ajuste 4 → novo 6; nova data 09/12 + ajuste 7 → novo 11 (4 revisados + 7). `node --check` 28/28.
  **Não publicado**; Air Locks intocado.
