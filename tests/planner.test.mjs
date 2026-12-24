import test from "node:test";
import assert from "node:assert/strict";
import { distribute, parseBudget, requirements, simulate } from "../src/lib/planner.ts";

const today = "2026-12-24";
const goal = (id, cents, deadline = "2027-01-24", priority = 2, saved = 0n) =>
  ({ id, name: id, category: "other", target_amount_cents: cents, saved, deadline, priority });
const rows = (...goals) => requirements(goals, today);
const trio = rows(goal("a", 300, "2027-03-01", 3), goal("b", 100, "2027-01-01", 1));
const sum = list => list.reduce((total, n) => total + n, 0n);

test("orçamento usa o formato brasileiro e distingue zero de entrada inválida", () => {
  assert.equal(parseBudget("1.234,56"), 123456n);
  assert.equal(parseBudget("0,00"), 0n);
  assert.equal(parseBudget("90.071.992.547.409,91"), BigInt(Number.MAX_SAFE_INTEGER));
  for (const text of ["", "-5", "1,555", "1e8", "2.2", "Infinity", "90.071.992.547.409,92"])
    assert.equal(parseBudget(text), null);
});

const strategies = ["balanced", "priority", "deadline"];

function checkMonths(data, budget, strategy) {
  const plan = simulate(data, today, budget, strategy);
  let pending = data;
  const history = [];
  while (pending.length) {
    assert.ok(history.length < 1000);
    const { amounts, unused } = distribute(pending, budget, strategy);
    assert.equal(sum(amounts) + unused, budget);
    assert.equal(sum(amounts), [budget, sum(pending.map(r => r.balance))].reduce((a,b) => a < b ? a : b));
    const month = data.map(row => amounts[pending.findIndex(x => x.goal.id === row.goal.id)] ?? 0n);
    history.push([...month, unused]);
    pending = pending.flatMap((row, i) => {
      assert.ok(amounts[i] >= 0n && amounts[i] <= row.balance);
      const balance = row.balance - amounts[i];
      if (balance) return [{ ...row, balance, due: row.due - 1 }];
      assert.equal(plan.items.find(x => x.goal.id === row.goal.id).cycles, BigInt(history.length));
      return [];
    });
  }
  assert.deepEqual(history[0], [...plan.items.map(i => i.amount), plan.unused]);
  assert.equal(plan.finalUnused, history.at(-1).at(-1));
  return history;
}

test("homologação de R$ 9.936,72 sem teto pelo prazo", () => {
  const data = rows(goal("a", 2000000, "2027-11-24", 3), goal("b", 1500000, "2027-03-24", 1));
  assert.deepEqual(checkMonths(data, 993672n, "balanced"), [
    [496836n,496836n,0n], [496836n,496836n,0n], [496836n,496836n,0n],
    [509492n,9492n,474688n],
  ]);
  assert.deepEqual(simulate(data,today,993672n,"balanced").items.map(x => x.delta), [-7,1]);
  assert.deepEqual(checkMonths(data,993672n,"priority")[2], [509492n,484180n,0n]);
  assert.deepEqual(checkMonths(data,993672n,"deadline")[0], [212930n,780742n,0n]);
});

for (const [count, budget, share] of [[2,1000000n,500000n],[3,900000n,300000n],[4,1000000n,250000n]]) {
  test("divisão igual entre " + count + " metas", () => {
    const data = rows(...Array.from({length:count}, (_,i) => goal(String(i),2000000)));
    for (const strategy of strategies)
      assert.deepEqual(checkMonths(data,budget,strategy)[0], [...Array(count).fill(share),0n]);
  });
}

test("saldo pequeno libera a sobra no próprio mês e sai do próximo", () => {
  const data = rows(goal("a",50000),goal("b",2000000),goal("c",1500000));
  for (const strategy of strategies)
    assert.deepEqual(checkMonths(data,1000000n,strategy), [
      [50000n,475000n,475000n,0n], [0n,500000n,500000n,0n],
      [0n,500000n,500000n,0n], [0n,525000n,25000n,450000n],
    ]);
});

test("R$ 15 mil distribuídos por peso, com prazos independentes", () => {
  const data = rows(goal("a",1500000,"2027-04-01",3),goal("b",1500000,"2027-01-01",2),goal("c",1500000,"2027-02-01",1));
  assert.deepEqual(checkMonths(data,1500000n,"priority"), [
    [750000n,500000n,250000n,0n],
    [750000n,500000n,250000n,0n],
    [0n,500000n,1000000n,0n],
  ]);
  const plan = simulate(data,today,1500000n,"priority");
  assert.deepEqual(plan.items.map(i => i.delta),[-2,2,1]);
});

test("pesos repetidos, seleção parcial e redistribuição em cascata", () => {
  const data = rows(goal("a",10,today,3),goal("b",35,today,3),goal("c",100,today,2),goal("d",100,today,1));
  assert.deepEqual(distribute(data,27n,"priority").amounts,[9n,9n,6n,3n]);
  assert.deepEqual(distribute(data.slice(1),60n,"priority").amounts,[30n,20n,10n]);
  assert.deepEqual(checkMonths(data,105n,"priority"),[
    [10n,35n,40n,20n,0n],[0n,0n,60n,45n,0n],[0n,0n,0n,35n,70n],
  ]);
});

test("maiores frações recebem os centavos após o limite pelo saldo", () => {
  const data = rows(goal("a",1,today,3),goal("b",100,today,2),goal("c",100,today,1));
  assert.deepEqual(distribute(data,6n,"priority").amounts,[1n,3n,2n]);
  assert.deepEqual(distribute(data,1n,"priority").amounts,[1n,0n,0n]);
  assert.deepEqual(distribute([...data].reverse(),6n,"priority").amounts,[2n,3n,1n]);
});

test("vencidas e prazos imediatos têm peso máximo independentemente da prioridade", () => {
  const data = rows(goal("a",100,today,1),goal("b",100,today,3),goal("c",40,"2026-11-30"),goal("d",10,"2026-12-25"));
  assert.deepEqual(checkMonths(data,100n,"deadline")[0],[30n,30n,30n,10n,0n]);
  const p = simulate(data,today,100n,"deadline");
  assert.equal(p.items[2].delta,2);
  assert.equal(p.items[2].duration,1n);
  assert.equal(p.punctual,1);
  const yesterday = simulate(rows(goal("x",1,"2026-12-23")),today,1n,"deadline");
  assert.equal(yesterday.punctual,0);
  assert.equal(yesterday.items[0].expired,true);
});

test("seleção parcial, concluída, orçamento superior e preservação dos dados", () => {
  const g = Object.freeze(goal("a",110,"2027-03-24",2,10n));
  const data = rows(g,goal("b",50),goal("c",10,today,1,12n));
  assert.equal(data.length,2);
  const selected = Object.freeze([Object.freeze(data[0])]);
  assert.deepEqual(checkMonths(selected,500n,"balanced"),[[100n,400n]]);
  assert.equal(simulate([],today,500n,"deadline").unused,500n);
  assert.equal(g.saved,10n);
  assert.equal(data[0].balance,100n);
  assert.equal(data[1].balance,50n);
});

test("zero não cria previsão, negativo é rejeitado", () => {
  for (const strategy of strategies) {
    const p = simulate(trio,today,0n,strategy);
    assert.ok(p.items.every(i => i.forecast === null && i.amount === 0n));
    assert.throws(() => simulate(trio,today,-1n,strategy), RangeError);
  }
});

test("centavos indivisíveis seguem o ID, mesmo em ordem inversa", () => {
  const data = rows(goal("c",3),goal("a",3),goal("b",3));
  for (const strategy of strategies) {
    assert.deepEqual(checkMonths(data,2n,strategy)[0],[0n,1n,1n,0n]);
    assert.deepEqual(distribute([...data].reverse(),5n,strategy).amounts,[2n,2n,1n]);
  }
});

test("projeção otimizada coincide com o rateio mês a mês e conserva o orçamento", () => {
  for (let i=1;i<=80;i++) {
    const data = rows(...Array.from({length:6},(_,j) =>
      goal(String(j),1+(i*31+j*17)%89,"2027-01-0"+(1+(j+i)%3),1+(i*j)%3)));
    for (const strategy of strategies) checkMonths(data,BigInt(i),strategy);
  }
});

test("horizonte extremo e somas acima do inteiro seguro", () => {
  const n = Number.MAX_SAFE_INTEGER;
  const data = rows(goal("a", n), goal("b", n));
  const p = simulate(data, today, 1n, "priority");
  assert.equal(p.items[1].cycles, BigInt(n)*2n);
  assert.ok(p.items.every(x => x.forecast === null));
});

test("prazos de dois e quatro meses passam a um e três antes da primeira quitação", () => {
  const data = rows(goal("a",200,"2027-02-24"),goal("b",280,"2027-04-24"));
  assert.deepEqual(checkMonths(data,120n,"deadline"),[
    [80n,40n,0n], [90n,30n,0n], [30n,90n,0n], [0n,120n,0n],
  ]);
  const plan = simulate(data,today,120n,"deadline");
  assert.deepEqual(plan.items.map(item => item.delta),[1,0]);
  assert.deepEqual(data.map(row => row.due),[2,4]);
});

test("prazos redistribuem o saldo pequeno mantendo a proporção entre as demais", () => {
  const data = rows(goal("a",10),goal("b",120,"2027-02-24"),goal("c",150,"2027-04-24"));
  assert.deepEqual(checkMonths(data,100n,"deadline"),[
    [10n,60n,30n,0n], [0n,60n,40n,0n], [0n,0n,80n,20n],
  ]);
});

test("um centavo favorece a maior urgência e meses iguais empatam", () => {
  const data = rows(goal("a",5,"2027-03-01"),goal("b",5,"2027-01-31"),goal("c",5,"2027-01-31"));
  assert.deepEqual(distribute(data,1n,"deadline").amounts,[0n,1n,0n]);
  assert.deepEqual(distribute(data,7n,"deadline").amounts,[1n,3n,3n]);
  checkMonths(data,1n,"deadline");
});
