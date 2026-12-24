import { UtmCapture } from "./UtmCapture";
import type { Metadata } from "next";
import { LandingMotion } from "./LandingMotion";
import { FinancialLink } from "../components/AccountNavigation";
import { ArrowRight, Calculator, ChartNoAxesColumnIncreasing, CircleCheck, Plane, Target } from "lucide-react";
import { Banner } from "../components/ui/Banner";
import { ProgressBar } from "../components/ui/ProgressBar";

const title = "Planeje e acompanhe suas metas financeiras";
const description = "Defina uma meta financeira, descubra quanto economizar por mês e acompanhe seus aportes e seu progresso com o MetaCerta.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title: title + " | MetaCerta", description, locale: "pt_BR", type: "website", siteName: "MetaCerta" },
};

function CreateGoalLink({ final = false }: { final?: boolean }) {
  return (
    <FinancialLink href="/metas/nova"
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold ${final
        ? "bg-accent text-brand hover:bg-emerald-300 focus-visible:outline-white"
        : "bg-action text-white hover:bg-brand"}`}>
      {final ? "Criar minha meta" : "Criar minha primeira meta"} <ArrowRight size={18} />
    </FinancialLink>
  );
}

function RevealText({ text, byWord = false, accent = "" }: { text: string; byWord?: boolean; accent?: string }) {
  let index = 0;
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" data-text>
        {text.split(" ").map((word, i) => (
          <span key={i}>
            {i > 0 && " "}
            <span className={accent.split(" ").includes(word) ? "inline-block text-action" : "inline-block"}>
              {(byWord ? [word] : Array.from(word)).map((part, j) => (
                <span key={j} data-part style={{ animationDelay: index++ * (byWord ? 36 : 23) + "ms" }}>{part}</span>
              ))}
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

function ExampleGoal() {
  return (
    <figure className="relative isolate mx-auto w-full max-w-[560px] overflow-hidden rounded-3xl bg-[#ccefe4] px-4 pt-20 pb-6 sm:px-10 sm:pt-28 sm:pb-10">
      <svg aria-hidden="true" viewBox="0 0 540 440" preserveAspectRatio="xMidYMin slice" className="absolute inset-0 -z-10 size-full">
        <circle cx="411" cy="100" r="62" fill="#fff6ce" />
        <path fill="#85cfb9" d="M0 155 115 72 274 174 461 108 540 153V440H0Z" />
        <path fill="#42ac91" d="M0 116 238 265 540 94V440H0Z" />
        <path fill="#0c795f" d="M0 194Q170 309 540 180V440H0Z" />
        <path fill="#074c40" d="M0 230Q91 282 540 366V440H0ZM540 241Q461 340 0 433V440H540Z" />
      </svg>
      <svg aria-hidden="true" viewBox="0 0 540 110"
        className="absolute top-0 left-1/2 -z-10 w-full min-w-[470px] -translate-x-1/2">
        <defs>
          <path id="flight-route" d="M-10 105C85 5 254 17 222 43S151 19 350 46" />
          <mask id="flight-trail" maskUnits="userSpaceOnUse" x="-10" y="0" width="550" height="120">
            <use href="#flight-route" data-trail stroke="white" strokeWidth="5" fill="none" />
          </mask>
        </defs>
        <use href="#flight-route" mask="url(#flight-trail)" stroke="#06674e" strokeWidth="2" strokeDasharray="6 6" fill="none" />
        <g data-plane transform="translate(350 46) rotate(51)">
          <Plane x="-21" y="-21" width="42" height="42" color="#0f2923" fill="white" strokeWidth="1.5" />
        </g>
      </svg>
      <div data-reveal="demo" className="mx-auto max-w-sm tabular-nums rounded-panel bg-surface p-5 shadow-xl shadow-brand/15 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 font-semibold"><Plane className="size-9 rounded-xl bg-emerald-50 p-2 text-action" /> Viagem ao Chile</p>
          <span className="text-xs font-medium text-muted">Exemplo</span>
        </div>
        <div className="mt-6 mb-3 flex flex-wrap items-end justify-between gap-1">
          <div>
            <p className="text-sm text-muted">Valor acumulado</p>
            <p className="text-2xl font-bold tracking-tight max-[350px]:text-xl" data-saved>R$ 7.200,00</p>
          </div>
          <strong data-percent className="text-lg text-action">60%</strong>
        </div>
        <ProgressBar value={60} label="Progresso da viagem de exemplo" />
        <p className="mt-2 text-sm text-muted">Objetivo de R$ 12.000,00</p>
        <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-action">
          <p className="text-sm font-medium">Valor a guardar por mês</p>
          <p className="text-xl font-bold">
            <span data-monthly className="inline-block min-w-[6em]">R$ 600,00</span>{" "}
            <span className="inline-block text-sm font-normal">por 8 meses</span>
          </p>
        </div>
      </div>
    </figure>
  );
}

const steps = [
  { icon: Target, title: "Defina sua meta", text: "Entre ou crie sua conta. Escolha o que quer conquistar, o valor e a data limite." },
  { icon: Calculator, title: "Veja quanto guardar", text: "O MetaCerta divide o valor que falta pelos meses disponíveis." },
  { icon: ChartNoAxesColumnIncreasing, title: "Acompanhe sua evolução", text: "Registre o dinheiro que você guardou como um aporte e veja a estimativa mensal mudar." },
];

export default function Home() {
  return (
    <LandingMotion>
      <UtmCapture />
      <section className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14 lg:py-6">
        <div>
          <h1 data-reveal className="text-[clamp(2.25rem,5vw,4.25rem)] leading-[1.07] font-semibold tracking-[-0.05em] text-balance">
            <RevealText text="Grandes objetivos começam com um plano." accent="um plano." />
          </h1>
          <p data-reveal="later" className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
            <RevealText byWord text="Transforme seus sonhos em metas financeiras, descubra quanto economizar por mês e acompanhe cada conquista." />
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 max-sm:flex-col max-sm:items-stretch">
            <CreateGoalLink />
            <FinancialLink href="/dashboard" className="py-3 text-center font-semibold hover:underline">Acessar meu painel</FinancialLink>
          </div>
        </div>
        <ExampleGoal />
      </section>

      <section className="my-16 border-t border-line pt-12 md:my-20">
        <h2 data-reveal className="text-3xl font-semibold tracking-tight"><RevealText text="Como funciona" /></h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, text }, index) => (
            <li data-reveal key={title}>
              <Icon className="mb-4 size-11 rounded-xl bg-emerald-100 p-2.5 text-action" />
              <h3 className="text-xl font-semibold tracking-tight"><RevealText text={`${index + 1}. ${title}`} /></h3>
              <p className="mt-2 leading-relaxed text-muted"><RevealText byWord text={text} /></p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mb-10 grid items-center gap-6 rounded-panel border border-line bg-surface p-6 sm:p-10 md:grid-cols-2">
        <h2 data-reveal className="max-w-sm text-3xl font-semibold tracking-tight text-balance"><RevealText text="Suas economias em um só lugar" /></h2>
        <ul className="space-y-4">
          {["Veja o saldo e quanto falta para cada objetivo.", "Histórico de aportes por data, com valor e descrição.", "Barra de progresso para comparar suas metas no painel."].map(text => (
            <li data-reveal key={text} className="flex gap-3"><CircleCheck className="mt-0.5 size-5 shrink-0 text-action" /><RevealText byWord text={text} /></li>
          ))}
        </ul>
      </section>

      <div data-reveal>
        <Banner>
          <h2 className="mb-6 max-w-sm text-3xl font-semibold tracking-tight text-balance sm:text-4xl"><RevealText text="Qual será sua próxima conquista?" /></h2>
          <CreateGoalLink final />
        </Banner>
      </div>
      <footer data-reveal className="mt-12 flex flex-wrap items-center justify-between gap-4 text-sm text-muted">
        <p className="flex items-center gap-2 text-lg font-bold text-[light-dark(#0f2923,#eff8f6)]"><Target className="text-action" />MetaCerta</p>
        <p><RevealText byWord text="Ferramenta de planejamento financeiro. Registramos as metas e economias que você informa, sem realizar transferências bancárias." /></p>
      </footer>
    </LandingMotion>
  );
}
