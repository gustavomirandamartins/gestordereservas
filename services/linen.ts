
export const getCostaEspanaLinen = (guests: number, nights: number): string[] => {
  const isLong = nights > 5;
  const g = Math.min(Math.max(guests, 1), 4); // Clamps between 1 and 4 as per rules

  const rules: Record<number, { short: string[], long: string[] }> = {
    1: {
      short: [
        "1 toalha de banho", "1 toalha de rosto", "1 lençol casal elástico",
        "1 lençol casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "1 manta", "1 tapete de banheiro"
      ],
      long: [
        "2 toalhas de banho", "2 toalhas de rosto", "2 lençóis casal elástico",
        "2 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    },
    2: {
      short: [
        "2 toalhas de banho", "2 toalhas de rosto", "1 lençol casal elástico",
        "2 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "1 tapete de banheiro"
      ],
      long: [
        "4 toalhas de banho", "4 toalhas de rosto", "2 lençóis casal elástico",
        "4 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    },
    3: {
      short: [
        "3 toalhas de banho", "2 toalhas de rosto", "2 lençóis casal elástico",
        "3 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "1 tapete de banheiro"
      ],
      long: [
        "6 toalhas de banho", "4 toalhas de rosto", "4 lençóis casal elástico",
        "6 lençóis casal de cobrir", "1 edredom", "2 fronhas edredom",
        "6 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    },
    4: {
      short: [
        "4 toalhas de banho", "2 toalhas de rosto", "2 lençóis casal elástico",
        "1 lençol solteiro elástico", "3 lençóis casal de cobrir",
        "1 lençol solteiro de cobrir", "1 edredom", "2 fronhas edredom",
        "4 fronhas", "2 mantas", "1 tapete de banheiro"
      ],
      long: [
        "8 toalhas de banho", "4 toalhas de rosto", "4 lençóis casal elástico",
        "2 lençóis solteiro elástico", "6 lençóis casal de cobrir",
        "2 lençóis solteiro de cobrir", "1 edredom", "2 fronhas edredom",
        "8 fronhas", "2 mantas", "2 tapetes de banheiro"
      ]
    }
  };

  return isLong ? rules[g].long : rules[g].short;
};
