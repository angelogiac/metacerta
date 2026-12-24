# Planejador inteligente

A rota `/planejador` usa a mesma verificação de conta permanente e a mesma leitura protegida por RLS do dashboard. O navegador recebe as metas em aberto e os saldos necessários. A simulação não usa chaves administrativas, serviços de IA, gravações ou armazenamento local. Um recarregamento atualiza os saldos e reinicia os controles.

## Rateio mensal

O orçamento se repete a cada mês. O único teto por meta é o saldo que falta. O rateio usa centavos inteiros (bigint), sem juros nem alteração de saldos reais.

- Equilibrada divide igualmente entre todas as metas pendentes.
- Prioridades primeiro divide o orçamento pela soma dos pesos das metas pendentes e multiplica a parcela pelo peso de cada meta (alta 3, média 2, baixa 1). Após quitar saldos menores que a cota, recalcula a divisão no mesmo mês usando os pesos restantes. Centavos indivisíveis seguem as maiores frações, com desempate por UUID crescente.
- Prazos primeiro usa o inverso dos meses restantes, com mínimo de um mês no denominador. A cada ciclo, desconta um mês dos prazos e recalcula a divisão. Vencidas começam desmarcadas. Se selecionadas, recebem o mesmo peso de metas com até um mês restante e nunca contam como pontuais.

Em todas as estratégias, a sobra de uma quitação é redistribuída no mesmo mês. Nas duas estratégias proporcionais, centavos extras seguem as maiores frações. Empates seguem o UUID crescente. Apenas o último mês pode ter sobra.

## Calendário

O primeiro mês é o próximo, salvo quando há prazo selecionado neste mês ou vencido. Nesse caso, o rateio começa no mês atual para todo o conjunto. As previsões comparam mês e ano no calendário de Brasília. Com orçamento zero não há previsão. Datas após dezembro de 9999 ficam fora do horizonte de exibição.

A projeção agrupa meses de rateio idêntico. No rateio por prioridade, recalcula o mês de quitação separadamente para refletir a redistribuição e os arredondamentos. Isso evita percorrer um a um os meses de projeções muito longas.
