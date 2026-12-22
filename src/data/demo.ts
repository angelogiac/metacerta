export type Goal = {
  id: string;
  name: string;
  target: string;
  saved: string;
  remaining: string;
  monthly: string;
  deadline: string;
  progress: number;
  category: "travel" | "reserve" | "home";
};

export const totalSaved = "R$ 18.500,00";

export const goals: Goal[] = [
  {
    id: "1", name: "Viagem internacional", category: "travel",
    target: "R$ 10.000,00", saved: "R$ 4.500,00", progress: 45,
    remaining: "R$ 5.500,00", monthly: "R$ 500,00", deadline: "Nov 2027",
  },
  {
    id: "2", name: "Reserva de emergência", category: "reserve",
    target: "R$ 15.000,00", saved: "R$ 9.000,00", progress: 60,
    remaining: "R$ 6.000,00", monthly: "R$ 500,00", deadline: "Dez 2027",
  },
  {
    id: "3", name: "Casa própria", category: "home",
    target: "R$ 25.000,00", saved: "R$ 5.000,00", progress: 20,
    remaining: "R$ 20.000,00", monthly: "R$ 800,00", deadline: "Jan 2029",
  },
];
